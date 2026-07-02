#!/usr/bin/env npx tsx
/**
 * CLI voice model benchmark — website (voice/proxy WS) and telephony (WS simulator).
 *
 * Telephony does NOT place a real PSTN call. It simulates the provider media stream:
 * - exotel: GET /api/exotel/get-vapi-url → WS with exotel=true + connected/start/media
 * - twilio: same endpoint with telephony=twilio → WS with twilio=true + μ-law media
 *
 * Real Twilio outbound calls use POST /api/twilio/create-call (not this benchmark).
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import WebSocket from 'ws';
import {
  BENCHMARK_CONVERSATION_TURNS,
  benchmarkOutputInstructions,
  createEmptyReport,
  createEmptyBenchmarkTurn,
  detectEmailMention,
  DEFAULT_BENCHMARK_SITE_ID,
  evaluateIntroResponse,
  evaluateTurnResponse,
  finalizeBenchmarkReport,
  formatAgentResponseLog,
  formatAgentTranscriptChunkLog,
  type BenchmarkTurnResult,
  type BenchmarkWsEvent,
  type VoiceModelBenchmarkReport,
} from '../../../e2e/helpers/voice-model-benchmark';
import { writeBenchmarkReport } from '../../../e2e/helpers/voice-model-benchmark-report';
import {
  BENCHMARK_INTERRUPT_PROMPT,
  createEmptyTelephonyBehaviors,
  evaluateEmailTiming,
  evaluateInterruptResponsiveness,
  evaluateRapidSuccessionBehavior,
  formatTelephonyBehaviorLog,
  formatTelephonySttWindowLog,
  getInterruptProbeTurnSpec,
  getRapidSuccessionTurnSpecs,
  loadInterruptPcm16,
  selectTelephonySttMuLawChunks,
  TELEPHONY_MIN_AGENT_CHUNKS_BEFORE_BARGE_IN,
  parseTelephonyTranscriptMessage,
  type BenchmarkTelephonyBehaviors,
  type TelephonySttSelectionStrategy,
  type TimestampedMuLawChunk,
} from '../../../e2e/helpers/voice-model-benchmark-telephony';
import { enrichAgentTextWithStt } from '../../../e2e/helpers/voice-model-benchmark-stt';

type Channel = 'website' | 'telephony' | 'all';
type TelephonyProvider = 'exotel' | 'twilio';

interface CliArgs {
  channel: Channel;
  baseUrl: string;
  siteId: string;
  audioDir: string;
  telephonyProvider: TelephonyProvider;
}

function logStep(msg: string): void {
  console.log(`[model-benchmark:telephony] ${msg}`);
}

function createBenchmarkTracker(
  sessionStart: number,
  phaseRef: { current: string },
): TurnTracker {
  return createTurnTracker(sessionStart, {
    getActivePhase: () => phaseRef.current,
    onTranscript: (phase, role, text) => {
      console.log(formatAgentTranscriptChunkLog(phase, role, text));
    },
  });
}

function parseTelephonyProvider(raw: string | undefined): TelephonyProvider {
  const value = (raw ?? process.env.ASKABLE_BENCHMARK_TELEPHONY_PROVIDER ?? 'twilio').toLowerCase();
  return value === 'exotel' ? 'exotel' : 'twilio';
}

function appendTelephonyProtocolMarker(wsUrl: string, provider: TelephonyProvider): string {
  try {
    const parsed = new URL(wsUrl);
    parsed.searchParams.delete('twilio');
    parsed.searchParams.delete('exotel');
    parsed.searchParams.set(provider, 'true');
    if (!parsed.searchParams.has('sample-rate') && !parsed.searchParams.has('sampleRate')) {
      parsed.searchParams.set('sample-rate', '8000');
    }
    return parsed.toString();
  } catch {
    const key = `${provider}=true`;
    return wsUrl.includes('?') ? `${wsUrl}&${key}` : `${wsUrl}?${key}`;
  }
}

function parseArgs(argv: string[]): CliArgs {
  const map = new Map<string, string>();
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) continue;
    const key = a.slice(2);
    const val = argv[i + 1];
    if (val && !val.startsWith('--')) {
      map.set(key, val);
      i++;
    } else {
      map.set(key, 'true');
    }
  }
  const channel = (map.get('channel') ?? 'all') as Channel;
  const baseUrl = (
    map.get('base-url') ??
    process.env.ASKABLE_BENCHMARK_BASE_URL ??
    process.env.PLAYWRIGHT_TEST_BASE_URL ??
    'http://localhost:3000'
  ).replace(/\/$/, '');
  return {
    channel,
    baseUrl,
    siteId: map.get('site-id') ?? process.env.ASKABLE_BENCHMARK_SITE_ID ?? DEFAULT_BENCHMARK_SITE_ID,
    audioDir:
      map.get('audio-dir') ??
      path.resolve(process.cwd(), 'scripts/perf/audio/askable-questions'),
    telephonyProvider: parseTelephonyProvider(map.get('telephony-provider')),
  };
}

async function sleep(ms: number): Promise<void> {
  await new Promise((r) => setTimeout(r, ms));
}

async function loadTurnPcm16(audioDir: string, turnIndex: number): Promise<Buffer> {
  const file = path.join(audioDir, `askable-turn-${turnIndex}.linear16.b64`);
  const content = await fs.readFile(file, 'utf8');
  return Buffer.from(content.trim(), 'base64');
}

function downsample16kTo8k(pcm16Buf: Buffer): Buffer {
  const samples = new Int16Array(pcm16Buf.buffer, pcm16Buf.byteOffset, pcm16Buf.length / 2);
  const out = new Int16Array(Math.floor(samples.length / 2));
  for (let i = 0; i < out.length; i++) out[i] = samples[i * 2]!;
  return Buffer.from(out.buffer);
}

function encodePcm16SampleToMuLaw(sample: number): number {
  const BIAS = 0x84;
  const CLIP = 32635;
  let pcm = Math.max(-32768, Math.min(32767, sample));
  let sign = 0;
  if (pcm < 0) {
    sign = 0x80;
    pcm = -pcm;
  }
  if (pcm > CLIP) pcm = CLIP;
  pcm += BIAS;
  let exponent = 7;
  for (let expMask = 0x4000; (pcm & expMask) === 0 && exponent > 0; exponent--, expMask >>= 1) {
    // no-op
  }
  const mantissa = (pcm >> (exponent + 3)) & 0x0f;
  return (~(sign | (exponent << 4) | mantissa)) & 0xff;
}

function pcm16BufferToMuLawBase64(pcm16: Buffer): string {
  const sampleCount = Math.floor(pcm16.length / 2);
  const muLaw = Buffer.alloc(sampleCount);
  for (let i = 0; i < sampleCount; i++) {
    muLaw[i] = encodePcm16SampleToMuLaw(pcm16.readInt16LE(i * 2));
  }
  return muLaw.toString('base64');
}

async function createWebsiteSession(baseUrl: string, siteId: string): Promise<{
  wsUrl: string;
  sessionId: string;
  modelId: string | null;
}> {
  const fingerprint = `benchmark-${Date.now()}`;
  const res = await fetch(`${baseUrl}/api/voice/proxy`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: baseUrl },
    body: JSON.stringify({ siteId, fingerprint, language: 'en-IN' }),
  });
  if (!res.ok) throw new Error(`/api/voice/proxy HTTP ${res.status}`);
  const body = (await res.json()) as {
    wsUrl?: string;
    sessionId?: string;
    model?: string;
    modelId?: string;
  };
  if (!body.wsUrl) throw new Error('voice/proxy missing wsUrl');
  return {
    wsUrl: body.wsUrl,
    sessionId: body.sessionId ?? '',
    modelId: body.modelId ?? body.model ?? null,
  };
}

async function createTelephonySession(
  baseUrl: string,
  siteId: string,
  sampleIndex: number,
  provider: TelephonyProvider,
): Promise<{ wsUrl: string; sessionId: string }> {
  const callSid = `benchmark-${provider}-${Date.now()}-${sampleIndex}`;
  const from = process.env.ASKABLE_PERF_EXOTEL_FROM ?? process.env.ASKABLE_PERF_TWILIO_FROM ?? '+15550000001';
  const to = process.env.ASKABLE_PERF_EXOTEL_TO ?? process.env.ASKABLE_PERF_TWILIO_TO ?? '+15550000002';
  const url = new URL(`${baseUrl}/api/exotel/get-vapi-url`);
  url.searchParams.set('telephony', provider);
  url.searchParams.set('From', from);
  url.searchParams.set('To', to);
  url.searchParams.set('CallSid', callSid);
  url.searchParams.set('siteId', siteId);
  logStep(`GET ${url.pathname}?telephony=${provider}&CallSid=${callSid}`);
  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`/api/exotel/get-vapi-url HTTP ${res.status}: ${await res.text()}`);
  const body = (await res.json()) as { url?: string; sessionId?: string };
  if (!body.url) throw new Error('get-vapi-url missing url');
  const wsUrl = appendTelephonyProtocolMarker(body.url, provider);
  logStep(`session ${body.sessionId ?? 'n/a'} provider=${provider}`);
  return { wsUrl, sessionId: body.sessionId ?? '' };
}

function isWsOpen(ws: WebSocket): boolean {
  return ws.readyState === WebSocket.OPEN;
}

interface TelephonyCallHandle {
  ws: WebSocket;
  tracker: TurnTracker;
  streamSid: string;
  seqRef: { value: number };
  sessionId: string;
  sessionStart: number;
  close(): void;
}

async function openTelephonyCall(
  args: CliArgs,
  provider: TelephonyProvider,
  sampleIndex: number,
  introMode: 'full' | 'minimal',
  phaseRef: { current: string },
): Promise<TelephonyCallHandle> {
  const session = await createTelephonySession(args.baseUrl, args.siteId, sampleIndex, provider);
  const ws = await connectWs(session.wsUrl, provider);
  const sessionStart = Date.now();
  const tracker = createBenchmarkTracker(sessionStart, phaseRef);
  ws.on('message', (raw) => tracker.ingestInbound(raw.toString(), 'telephony', provider));

  const streamSid = `benchmark-stream-${Date.now()}`;
  const seqRef = { value: 0 };
  const from = process.env.ASKABLE_PERF_EXOTEL_FROM ?? process.env.ASKABLE_PERF_TWILIO_FROM ?? '+15550000001';
  const to = process.env.ASKABLE_PERF_EXOTEL_TO ?? process.env.ASKABLE_PERF_TWILIO_TO ?? '+15550000002';

  logStep('sending connected + start events');
  ws.send(JSON.stringify({ event: 'connected', connected: { protocol: 'Call', version: '1.0.0' } }));
  ws.send(
    JSON.stringify({
      event: 'start',
      sequence_number: '1',
      stream_sid: streamSid,
      start: {
        stream_sid: streamSid,
        call_sid: `call-${Date.now()}`,
        account_sid: 'benchmark',
        from,
        to,
        media_format: {
          encoding: provider === 'twilio' ? 'audio/x-mulaw' : 'pcm16',
          sample_rate: '8000',
        },
      },
    }),
  );

  await waitForIntro(tracker, 60_000, 'agent-ready', ws);
  if (introMode === 'full') {
    // Do not wait for the full greeting — prod tears down idle calls after ~30s.
    await waitForTurnEnd(tracker, 10_000, 800, 'intro-tail', { ws });
  } else {
    // Let compliance intro finish so probe STT is not dominated by the opening script.
    await waitForTurnEnd(tracker, 20_000, 2000, 'session-intro', { ws });
    tracker.resetTurn();
  }

  return {
    ws,
    tracker,
    streamSid,
    seqRef,
    sessionId: session.sessionId,
    sessionStart,
    close() {
      if (isWsOpen(ws)) ws.close();
    },
  };
}

async function ensureOpenCall(
  handle: TelephonyCallHandle | null,
  args: CliArgs,
  provider: TelephonyProvider,
  sampleIndex: number,
  phaseRef: { current: string },
): Promise<TelephonyCallHandle> {
  if (handle && isWsOpen(handle.ws)) return handle;
  if (handle) {
    logStep('previous WebSocket closed — opening fresh session for next probe');
    handle.close();
  }
  return openTelephonyCall(args, provider, sampleIndex, 'minimal', phaseRef);
}

function connectWs(wsUrl: string, provider?: TelephonyProvider): Promise<WebSocket> {
  return new Promise((resolve, reject) => {
    const headers =
      provider === 'twilio' ? { 'User-Agent': 'Twilio.TmeWs/1.0' } : undefined;
    const ws = new WebSocket(wsUrl, { headers });
    const timer = setTimeout(() => reject(new Error('WS connect timeout')), 30_000);
    ws.once('open', () => {
      clearTimeout(timer);
      logStep(`WebSocket open → ${wsUrl.split('?')[0]}`);
      resolve(ws);
    });
    ws.once('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });
  });
}

interface TurnTracker {
  events: BenchmarkWsEvent[];
  startedAt: number;
  turnStartedAt: number;
  firstAgentMs: number | null;
  agentAudioChunks: number;
  agentTexts: string[];
  interrupted: boolean;
  clear: boolean;
  resetTurn(): void;
  markUserAudioEnd(): void;
  getUserAudioEndAtMs(): number | null;
  drainTelephonyMuLawChunks(): TimestampedMuLawChunk[];
  drainWebsitePcm16Chunks(): Buffer[];
  ingestInbound(raw: string, channel: 'website' | 'telephony', provider: TelephonyProvider): void;
  snapshot(): Pick<
    BenchmarkTurnResult,
    'firstAgentSignalMs' | 'agentAudioChunks' | 'agentTextSnippets' | 'interruptedReceived' | 'clearReceived'
  >;
}

function createTurnTracker(
  sessionStart: number,
  options?: {
    getActivePhase?: () => string;
    onTranscript?: (phase: string, role: 'assistant' | 'user', text: string) => void;
  },
): TurnTracker {
  const state = {
    events: [] as BenchmarkWsEvent[],
    startedAt: sessionStart,
    turnStartedAt: Date.now(),
    firstAgentMs: null as number | null,
    agentAudioChunks: 0,
    agentTexts: [] as string[],
    telephonyMuLawChunks: [] as TimestampedMuLawChunk[],
    websitePcm16Chunks: [] as Buffer[],
    userAudioEndAtMs: null as number | null,
    interrupted: false,
    clear: false,
  };
  const push = (direction: 'inbound' | 'outbound', kind: string, summary: string) => {
    state.events.push({ atMs: Date.now() - state.startedAt, direction, kind, summary });
  };
  return {
    get events() {
      return state.events;
    },
    get startedAt() {
      return state.startedAt;
    },
    get turnStartedAt() {
      return state.turnStartedAt;
    },
    get firstAgentMs() {
      return state.firstAgentMs;
    },
    get agentAudioChunks() {
      return state.agentAudioChunks;
    },
    get agentTexts() {
      return state.agentTexts;
    },
    get interrupted() {
      return state.interrupted;
    },
    get clear() {
      return state.clear;
    },
    resetTurn() {
      state.turnStartedAt = Date.now();
      state.firstAgentMs = null;
      state.agentAudioChunks = 0;
      state.agentTexts = [];
      state.telephonyMuLawChunks = [];
      state.websitePcm16Chunks = [];
      state.userAudioEndAtMs = null;
      state.interrupted = false;
      state.clear = false;
    },
    markUserAudioEnd() {
      state.userAudioEndAtMs = Date.now() - state.startedAt;
    },
    getUserAudioEndAtMs() {
      return state.userAudioEndAtMs;
    },
    drainTelephonyMuLawChunks() {
      const chunks = state.telephonyMuLawChunks;
      state.telephonyMuLawChunks = [];
      return chunks;
    },
    drainWebsitePcm16Chunks() {
      const chunks = state.websitePcm16Chunks;
      state.websitePcm16Chunks = [];
      return chunks;
    },
    ingestInbound(raw: string, channel: 'website' | 'telephony', provider: TelephonyProvider) {
      try {
        const msg = JSON.parse(raw) as Record<string, unknown>;
        if (channel === 'website') {
          if (msg.type === 'audio' || msg.data) {
            state.agentAudioChunks++;
            const audioB64 =
              typeof msg.audio === 'string'
                ? msg.audio
                : typeof msg.data === 'string'
                  ? msg.data
                  : null;
            if (audioB64) state.websitePcm16Chunks.push(Buffer.from(audioB64, 'base64'));
            if (state.firstAgentMs == null) state.firstAgentMs = Date.now() - state.turnStartedAt;
            push('inbound', 'audio', 'agent audio');
          }
          if (msg.type === 'text' && typeof msg.text === 'string') {
            state.agentTexts.push(msg.text);
            if (state.firstAgentMs == null) state.firstAgentMs = Date.now() - state.turnStartedAt;
            push('inbound', 'text', msg.text);
            options?.onTranscript?.(options?.getActivePhase?.() ?? 'website', 'assistant', msg.text);
          }
          if (msg.type === 'interrupted') {
            state.interrupted = true;
            push('inbound', 'interrupted', 'interrupted');
          }
        } else {
          if (msg.event === 'media' && (msg.media as { payload?: string })?.payload) {
            const payload = (msg.media as { payload: string }).payload;
            state.agentAudioChunks++;
            state.telephonyMuLawChunks.push({
              atMs: Date.now() - state.startedAt,
              data: Buffer.from(payload, 'base64'),
            });
            if (state.firstAgentMs == null) state.firstAgentMs = Date.now() - state.turnStartedAt;
            push('inbound', 'media', `agent audio (${provider})`);
          }
          const transcript = parseTelephonyTranscriptMessage(msg);
          if (transcript) {
            const phase = options?.getActivePhase?.() ?? 'telephony';
            if (transcript.role === 'assistant') {
              state.agentTexts.push(transcript.text);
              if (state.firstAgentMs == null) state.firstAgentMs = Date.now() - state.turnStartedAt;
              push('inbound', 'text', transcript.text);
              options?.onTranscript?.(phase, 'assistant', transcript.text);
            } else {
              push('inbound', 'userTranscript', transcript.text);
              options?.onTranscript?.(phase, 'user', transcript.text);
            }
          }
          if (msg.event === 'clear') {
            state.clear = true;
            push('inbound', 'clear', 'clear (interruption)');
          }
        }
      } catch {
        // ignore
      }
    },
    snapshot() {
      return {
        firstAgentSignalMs: state.firstAgentMs,
        agentAudioChunks: state.agentAudioChunks,
        agentTextSnippets: [...state.agentTexts],
        interruptedReceived: state.interrupted,
        clearReceived: state.clear,
      };
    },
  };
}

async function waitForIntro(
  tracker: TurnTracker,
  timeoutMs: number,
  label: string,
  ws?: WebSocket,
): Promise<number | null> {
  const start = Date.now();
  const deadline = start + timeoutMs;
  let lastLoggedSec = -1;
  while (Date.now() < deadline) {
    if (ws && !isWsOpen(ws)) {
      logStep(`${label}: WebSocket closed while waiting for intro`);
      return null;
    }
    if (tracker.agentAudioChunks > 0) return tracker.firstAgentMs;
    const elapsedSec = Math.floor((Date.now() - start) / 1000);
    if (elapsedSec >= 5 && elapsedSec % 5 === 0 && elapsedSec !== lastLoggedSec) {
      lastLoggedSec = elapsedSec;
      logStep(`waiting for ${label} — agentAudioChunks=${tracker.agentAudioChunks}`);
    }
    await sleep(100);
  }
  logStep(`timeout waiting for ${label} (${timeoutMs}ms)`);
  return null;
}

async function waitForTurnEnd(
  tracker: TurnTracker,
  timeoutMs: number,
  quietMs: number,
  label: string,
  options?: { requireAgentResponse?: boolean; ws?: WebSocket; noResponseGiveUpSec?: number },
): Promise<void> {
  let lastCount = 0;
  let lastTextCount = 0;
  let lastChange = Date.now();
  const deadline = Date.now() + timeoutMs;
  const start = Date.now();
  let lastLoggedSec = -1;
  const requireAgentResponse = options?.requireAgentResponse ?? false;
  const noResponseGiveUpSec = options?.noResponseGiveUpSec ?? 20;
  while (Date.now() < deadline) {
    if (options?.ws && !isWsOpen(options.ws)) {
      logStep(`${label}: WebSocket closed (state=${options.ws.readyState})`);
      return;
    }
    const textCount = tracker.agentTexts.length;
    if (tracker.agentAudioChunks > lastCount || textCount > lastTextCount) {
      lastCount = tracker.agentAudioChunks;
      lastTextCount = textCount;
      lastChange = Date.now();
    }
    const elapsedSec = Math.floor((Date.now() - start) / 1000);
    if (elapsedSec >= 5 && elapsedSec % 5 === 0 && elapsedSec !== lastLoggedSec) {
      lastLoggedSec = elapsedSec;
      const combined = tracker.agentTexts.join(' ').trim() || '(none)';
      logStep(
        `waiting for ${label} quiet — chunks=${tracker.agentAudioChunks} textSnippets=${textCount} stableFor=${Date.now() - lastChange}ms text=${JSON.stringify(combined)}`,
      );
    }
    const hasAgentSignal = tracker.firstAgentMs != null || textCount > 0;
    if (hasAgentSignal && Date.now() - lastChange >= quietMs) return;
    if (
      requireAgentResponse &&
      tracker.firstAgentMs == null &&
      tracker.agentTexts.length === 0 &&
      elapsedSec >= Math.min(noResponseGiveUpSec, Math.floor(timeoutMs / 1000))
    ) {
      logStep(`no agent response for ${label} after ${elapsedSec}s`);
      return;
    }
    await sleep(100);
  }
  logStep(`timeout waiting for ${label} quiet (${timeoutMs}ms)`);
}

async function sendWebsitePcmTurn(ws: WebSocket, pcm16: Buffer): Promise<void> {
  const chunkBytes = 3200;
  for (let offset = 0; offset < pcm16.length; offset += chunkBytes) {
    const chunk = pcm16.subarray(offset, Math.min(offset + chunkBytes, pcm16.length));
    ws.send(JSON.stringify({ type: 'audio', audio: chunk.toString('base64') }));
    await sleep(50);
  }
  ws.send(JSON.stringify({ type: 'audioStreamEnd' }));
}

async function sendTelephonyPcmTurn(
  ws: WebSocket,
  pcm8k: Buffer,
  streamSid: string,
  seqRef: { value: number },
  provider: TelephonyProvider,
  tracker?: TurnTracker,
): Promise<void> {
  const chunkBytes = 160; // 20ms @ 8kHz
  const interChunkDelayMs = 20;
  for (let offset = 0; offset < pcm8k.length; offset += chunkBytes) {
    const chunk = pcm8k.subarray(offset, Math.min(offset + chunkBytes, pcm8k.length));
    seqRef.value += 1;
    const payload =
      provider === 'twilio' ? pcm16BufferToMuLawBase64(chunk) : chunk.toString('base64');
    ws.send(
      JSON.stringify({
        event: 'media',
        sequence_number: String(seqRef.value),
        stream_sid: streamSid,
        media: { payload },
      }),
    );
    await sleep(interChunkDelayMs);
  }
  // Let server silence detector (750ms) flush audio_stream_end to Gemini.
  await sleep(900);
  tracker?.markUserAudioEnd();
}

async function waitForMinAgentChunks(
  tracker: TurnTracker,
  minChunks: number,
  timeoutMs: number,
  label: string,
  ws?: WebSocket,
): Promise<number> {
  const deadline = Date.now() + timeoutMs;
  let lastLoggedSec = -1;
  while (Date.now() < deadline) {
    if (ws && !isWsOpen(ws)) {
      logStep(`${label}: WebSocket closed (${tracker.agentAudioChunks}/${minChunks} chunks)`);
      return tracker.agentAudioChunks;
    }
    if (tracker.agentAudioChunks >= minChunks) {
      logStep(`${label}: agent speaking (${tracker.agentAudioChunks} chunks)`);
      return tracker.agentAudioChunks;
    }
    const elapsedSec = Math.floor((Date.now() - (deadline - timeoutMs)) / 1000);
    if (elapsedSec >= 5 && elapsedSec % 5 === 0 && elapsedSec !== lastLoggedSec) {
      lastLoggedSec = elapsedSec;
      logStep(`${label}: waiting ${tracker.agentAudioChunks}/${minChunks} agent chunks`);
    }
    await sleep(100);
  }
  logStep(`${label}: timeout with ${tracker.agentAudioChunks}/${minChunks} chunks`);
  return tracker.agentAudioChunks;
}

function sessionElapsedMs(tracker: TurnTracker): number {
  return Date.now() - tracker.startedAt;
}

async function runRapidSuccessionProbe(
  handle: TelephonyCallHandle,
  args: CliArgs,
  provider: TelephonyProvider,
): Promise<{
  behavior: BenchmarkTelephonyBehaviors['rapidSuccession'];
  turn: BenchmarkTurnResult;
  events: BenchmarkWsEvent[];
}> {
  const { ws, tracker, streamSid, seqRef } = handle;
  const { first, second } = getRapidSuccessionTurnSpecs();
  logStep(`rapid-succession probe: ${first.id} → ${second.id} without waiting for Q1 answer to finish`);
  const turnStart = Date.now();
  tracker.resetTurn();
  const turn = createEmptyBenchmarkTurn({
    turnId: 'rapid-succession',
    label: `Rapid succession (${first.id} → ${second.id})`,
    userPromptText: `${first.text} | ${second.text}`,
    startedAtMs: turnStart,
  });

  const pcmFirst = downsample16kTo8k(await loadTurnPcm16(args.audioDir, 2));
  await sendTelephonyPcmTurn(ws, pcmFirst, streamSid, seqRef, provider, tracker);

  const chunksBeforeSecond = await waitForMinAgentChunks(
    tracker,
    TELEPHONY_MIN_AGENT_CHUNKS_BEFORE_BARGE_IN,
    25_000,
    'rapid-succession pre-barge-in',
    ws,
  );

  const secondQuestionSentAtMs = sessionElapsedMs(tracker);
  const pcmSecond = downsample16kTo8k(await loadTurnPcm16(args.audioDir, 3));
  await sendTelephonyPcmTurn(ws, pcmSecond, streamSid, seqRef, provider, tracker);

  await waitForTurnEnd(tracker, 60_000, 2500, 'rapid-succession', {
    requireAgentResponse: true,
    ws,
    noResponseGiveUpSec: 25,
  });

  const behavior = evaluateRapidSuccessionBehavior({
    events: tracker.events,
    secondQuestionSentAtMs,
    agentChunksBeforeSecondQuestion: chunksBeforeSecond,
    firstQuestionId: first.id,
    secondQuestionId: second.id,
  });

  const snap = tracker.snapshot();
  Object.assign(turn, snap);
  await applyTelephonyStt('rapid-succession', turn, tracker.drainTelephonyMuLawChunks(), {
    afterMs: secondQuestionSentAtMs,
    strategy: 'last-substantive-after',
  });
  turn.combinedText = turn.agentTextSnippets.join(' ').trim();
  turn.evaluation = evaluateTurnResponse('rapid-succession', turn.agentTextSnippets, snap.agentAudioChunks);
  turn.turnEndMs = Date.now() - turnStart;
  turn.notes.push(...behavior.notes);

  return { behavior, turn, events: [...tracker.events] };
}

async function runInterruptProbe(
  handle: TelephonyCallHandle,
  args: CliArgs,
  provider: TelephonyProvider,
): Promise<{
  behavior: BenchmarkTelephonyBehaviors['interrupt'];
  turn: BenchmarkTurnResult;
  events: BenchmarkWsEvent[];
}> {
  const { ws, tracker, streamSid, seqRef } = handle;
  const spec = getInterruptProbeTurnSpec();
  logStep(`interrupt probe on ${spec.id}: wait for agent speech, then barge-in with pricing pivot`);
  const turnStart = Date.now();
  tracker.resetTurn();
  const turn = createEmptyBenchmarkTurn({
    turnId: 'interrupt-probe',
    label: 'Interrupt responsiveness',
    userPromptText: spec.text,
    startedAtMs: turnStart,
  });

  const pcmLong = downsample16kTo8k(await loadTurnPcm16(args.audioDir, 2));
  await sendTelephonyPcmTurn(ws, pcmLong, streamSid, seqRef, provider, tracker);

  const chunksBeforeInterrupt = await waitForMinAgentChunks(
    tracker,
    TELEPHONY_MIN_AGENT_CHUNKS_BEFORE_BARGE_IN,
    25_000,
    'interrupt pre-barge-in',
    ws,
  );

  await sleep(400);
  const interruptSentAtMs = sessionElapsedMs(tracker);
  tracker.resetTurn();
  const interruptPcm = downsample16kTo8k(await loadInterruptPcm16(args.audioDir));
  logStep(`sending interrupt audio (${BENCHMARK_INTERRUPT_PROMPT.slice(0, 60)}…)`);
  await sendTelephonyPcmTurn(ws, interruptPcm, streamSid, seqRef, provider, tracker);

  await waitForTurnEnd(tracker, 45_000, 2000, 'interrupt post-barge-in', {
    requireAgentResponse: true,
    ws,
    noResponseGiveUpSec: 25,
  });
  await waitForTurnEnd(tracker, 20_000, 2000, 'interrupt tail', { ws });

  const postInterruptChunks = tracker.agentAudioChunks;
  const behavior = evaluateInterruptResponsiveness({
    events: tracker.events,
    interruptSentAtMs,
    agentChunksBeforeInterrupt: chunksBeforeInterrupt,
    postInterruptChunks,
    duringTurnId: spec.id,
    pivotTextSnippets: tracker.agentTexts,
  });

  const snap = tracker.snapshot();
  Object.assign(turn, snap);
  turn.agentAudioChunks = postInterruptChunks;
  await applyTelephonyStt('interrupt-probe', turn, tracker.drainTelephonyMuLawChunks(), {
    afterMs: interruptSentAtMs,
    strategy: 'last-substantive-after',
  });
  turn.combinedText = turn.agentTextSnippets.join(' ').trim();
  turn.clearReceived = behavior.clearReceived;
  turn.evaluation = evaluateTurnResponse('interrupt-probe', turn.agentTextSnippets, postInterruptChunks);
  turn.turnEndMs = Date.now() - turnStart;
  turn.notes.push(...behavior.notes);

  return { behavior, turn, events: [...tracker.events] };
}

function syncLegacyInterruptionReport(
  report: VoiceModelBenchmarkReport,
  interrupt: BenchmarkTelephonyBehaviors['interrupt'],
): void {
  report.interruption.attempted = interrupt.attempted;
  report.interruption.duringTurnId = interrupt.duringTurnId;
  report.interruption.agentAudioChunksBeforeInterrupt = interrupt.agentChunksBeforeInterrupt;
  report.interruption.clearSignalMs = interrupt.clearAtMs;
  report.interruption.agentAudioChunksAfterInterrupt = interrupt.postInterruptChunks;
  report.interruption.success = interrupt.responsive || interrupt.clearReceived;
  report.interruption.notes = [...interrupt.notes];
}

async function applyTelephonyStt(
  phase: string,
  target: {
    agentTextSnippets: string[];
    combinedText?: string;
    agentAudioChunks: number;
    notes?: string[];
  },
  muLawChunks: TimestampedMuLawChunk[],
  sttOptions?: {
    afterMs?: number;
    strategy?: TelephonySttSelectionStrategy;
  },
): Promise<void> {
  const selection = selectTelephonySttMuLawChunks(muLawChunks, {
    afterMs: sttOptions?.afterMs,
    strategy: sttOptions?.strategy ?? 'last-substantive-after',
  });
  if (selection.chunkCount > 0) {
    console.log(formatTelephonySttWindowLog(phase, selection));
  }
  const windowNote = `after ${selection.afterMs}ms, ${selection.chunkCount} chunks, ${selection.strategy}`;
  const enriched = await enrichAgentTextWithStt({
    phase,
    agentTextSnippets: target.agentTextSnippets,
    agentAudioChunkCount: selection.chunkCount || target.agentAudioChunks,
    telephonyMuLawChunks: selection.buffers,
    sttWindowNote: windowNote,
  });
  if (enriched.logLine) console.log(enriched.logLine);
  if (enriched.snippets.length > 0) {
    target.agentTextSnippets = enriched.snippets;
    if (target.combinedText !== undefined) {
      target.combinedText = enriched.snippets.join(' ').trim();
    }
  }
  if (enriched.sttNote && target.notes) target.notes.push(enriched.sttNote);
}

async function applyWebsiteStt(
  phase: string,
  target: {
    agentTextSnippets: string[];
    combinedText?: string;
    agentAudioChunks: number;
    notes?: string[];
  },
  pcmChunks: Buffer[],
  sampleRateHertz = 16_000,
): Promise<void> {
  const enriched = await enrichAgentTextWithStt({
    phase,
    agentTextSnippets: target.agentTextSnippets,
    agentAudioChunkCount: target.agentAudioChunks,
    websitePcm16Chunks: pcmChunks,
    websiteSampleRateHertz: sampleRateHertz,
  });
  if (enriched.logLine) console.log(enriched.logLine);
  if (enriched.snippets.length > 0) {
    target.agentTextSnippets = enriched.snippets;
    if (target.combinedText !== undefined) {
      target.combinedText = enriched.snippets.join(' ').trim();
    }
  }
  if (enriched.sttNote && target.notes) target.notes.push(enriched.sttNote);
}

async function runWebsiteBenchmark(args: CliArgs): Promise<VoiceModelBenchmarkReport> {
  const report = createEmptyReport({
    channel: 'website',
    baseUrl: args.baseUrl,
    siteId: args.siteId,
  });
  const session = await createWebsiteSession(args.baseUrl, args.siteId);
  report.sessionId = session.sessionId;
  report.serverReportedModelId = session.modelId;

  const ws = await connectWs(session.wsUrl);
  const sessionStart = Date.now();
  const phaseRef = { current: 'intro' };
  const tracker = createBenchmarkTracker(sessionStart, phaseRef);
  ws.on('message', (raw) => tracker.ingestInbound(raw.toString(), 'website', 'exotel'));

  report.intro.firstAgentSignalMs = await waitForIntro(tracker, 90_000, 'intro');
  report.intro.waitMs = Date.now() - sessionStart;
  await waitForTurnEnd(tracker, 90_000, 2500, 'intro');
  const introSnap = tracker.snapshot();
  report.intro.agentAudioChunks = introSnap.agentAudioChunks;
  report.intro.agentTextSnippets = introSnap.agentTextSnippets;
  await applyWebsiteStt(
    'intro',
    {
      agentTextSnippets: report.intro.agentTextSnippets,
      combinedText: report.intro.combinedText,
      agentAudioChunks: report.intro.agentAudioChunks,
    },
    tracker.drainWebsitePcm16Chunks(),
  );
  report.intro.combinedText = report.intro.agentTextSnippets.join(' ').trim();
  report.intro.evaluation = evaluateIntroResponse(report.intro.agentTextSnippets, report.intro.agentAudioChunks);
  console.log(formatAgentResponseLog('intro', report.intro.agentTextSnippets, report.intro.agentAudioChunks));

  for (let i = 0; i < BENCHMARK_CONVERSATION_TURNS.length; i++) {
    const spec = BENCHMARK_CONVERSATION_TURNS[i];
    phaseRef.current = spec.id;
    const turnStart = Date.now();
    tracker.resetTurn();
    const turn = createEmptyBenchmarkTurn({
      turnId: spec.id,
      label: spec.label,
      userPromptText: spec.text,
      startedAtMs: turnStart,
    });

    try {
      const pcm = await loadTurnPcm16(args.audioDir, Math.min(i + 1, 5));
      await sendWebsitePcmTurn(ws, pcm);

      if (spec.id === 'q2') {
        report.interruption.attempted = true;
        report.interruption.duringTurnId = spec.id;
        const agentStartDeadline = Date.now() + 45_000;
        while (Date.now() < agentStartDeadline && tracker.agentAudioChunks === 0) {
          await sleep(150);
        }
        report.interruption.agentAudioChunksBeforeInterrupt = tracker.agentAudioChunks;
        if (tracker.agentAudioChunks > 0) {
          await sleep(800);
          tracker.resetTurn();
          await sendWebsitePcmTurn(ws, await loadTurnPcm16(args.audioDir, 1));
          await waitForTurnEnd(tracker, 35_000, 1500, `${spec.id} interrupt`);
          report.interruption.agentAudioChunksAfterInterrupt = tracker.agentAudioChunks;
          report.interruption.interruptedSignalMs =
            tracker.events.filter((e) => e.kind === 'interrupted').pop()?.atMs ?? null;
          report.interruption.success = tracker.interrupted || tracker.agentAudioChunks > 0;
        } else {
          report.interruption.notes.push('No agent audio before interrupt window');
        }
        await waitForTurnEnd(tracker, 30_000, 2000, `${spec.id} post-interrupt`);
      } else {
        await waitForTurnEnd(tracker, 90_000, 2000, spec.id);
      }

      const snap = tracker.snapshot();
      Object.assign(turn, snap);
      await applyWebsiteStt(spec.id, turn, tracker.drainWebsitePcm16Chunks());
      turn.combinedText = turn.agentTextSnippets.join(' ').trim();
      turn.evaluation = evaluateTurnResponse(spec.id, turn.agentTextSnippets, snap.agentAudioChunks);
      turn.emailMentionDetected = turn.agentTextSnippets.some((t) => detectEmailMention(t));
      turn.duplicateAgentBurst = snap.agentAudioChunks > 80;
      turn.turnEndMs = Date.now() - turnStart;
      console.log(formatAgentResponseLog(spec.id, turn.agentTextSnippets, snap.agentAudioChunks));
    } catch (e) {
      turn.notes.push(e instanceof Error ? e.message : String(e));
      report.errors.push(`Turn ${spec.id}: ${turn.notes[0]}`);
    }
    report.turns.push(turn);
  }

  report.events = tracker.events;
  ws.close();
  return finalizeBenchmarkReport(report);
}

async function runTelephonyBenchmark(args: CliArgs): Promise<VoiceModelBenchmarkReport> {
  const provider = args.telephonyProvider;
  logStep(`provider=${provider} (WS simulator — not a real PSTN call)`);

  const report = createEmptyReport({
    channel: 'telephony',
    baseUrl: args.baseUrl,
    siteId: args.siteId,
  });
  report.telephonyBehaviors = createEmptyTelephonyBehaviors();

  const allEvents: BenchmarkWsEvent[] = [];
  let sampleIndex = 0;
  const phaseRef = { current: 'intro' };

  // Session 1: intro + q1 (short intro tail to beat prod no-response timeout)
  const mainCall = await openTelephonyCall(args, provider, sampleIndex++, 'full', phaseRef);
  report.sessionId = mainCall.sessionId;

  const introSnap = mainCall.tracker.snapshot();
  report.intro.firstAgentSignalMs = introSnap.firstAgentMs;
  report.intro.waitMs = Date.now() - mainCall.sessionStart;
  report.intro.agentAudioChunks = introSnap.agentAudioChunks;
  report.intro.agentTextSnippets = introSnap.agentTextSnippets;
  report.intro.combinedText = introSnap.agentTextSnippets.join(' ').trim();
  await applyTelephonyStt('intro', report.intro, mainCall.tracker.drainTelephonyMuLawChunks(), {
    afterMs: 0,
    strategy: 'first-substantive',
  });
  await waitForTurnEnd(mainCall.tracker, 25_000, 2000, 'intro-complete', { ws: mainCall.ws });
  mainCall.tracker.resetTurn();
  report.intro.evaluation = evaluateIntroResponse(report.intro.agentTextSnippets, introSnap.agentAudioChunks);
  console.log(formatAgentResponseLog('intro', report.intro.agentTextSnippets, introSnap.agentAudioChunks));
  allEvents.push(...mainCall.tracker.events);

  const q1Spec = BENCHMARK_CONVERSATION_TURNS.find((t) => t.id === 'q1')!;
  phaseRef.current = 'q1';
  logStep('turn: q1 (after intro quiet)');
  const q1Start = Date.now();
  const q1Turn = createEmptyBenchmarkTurn({
    turnId: q1Spec.id,
    label: q1Spec.label,
    userPromptText: q1Spec.text,
    startedAtMs: q1Start,
  });
  try {
    const pcm8k = downsample16kTo8k(await loadTurnPcm16(args.audioDir, 1));
    await sendTelephonyPcmTurn(mainCall.ws, pcm8k, mainCall.streamSid, mainCall.seqRef, provider, mainCall.tracker);
    const userAudioEndAtMs = mainCall.tracker.getUserAudioEndAtMs();
    await waitForTurnEnd(mainCall.tracker, 60_000, 2000, 'q1', {
      requireAgentResponse: true,
      ws: mainCall.ws,
      noResponseGiveUpSec: 20,
    });
    const snap = mainCall.tracker.snapshot();
    Object.assign(q1Turn, snap);
    await applyTelephonyStt('q1', q1Turn, mainCall.tracker.drainTelephonyMuLawChunks(), {
      afterMs: userAudioEndAtMs ?? 0,
      strategy: 'last-substantive-after',
    });
    q1Turn.combinedText = q1Turn.agentTextSnippets.join(' ').trim();
    q1Turn.evaluation = evaluateTurnResponse('q1', q1Turn.agentTextSnippets, snap.agentAudioChunks);
    q1Turn.turnEndMs = Date.now() - q1Start;
    if (snap.agentAudioChunks === 0) q1Turn.notes.push('No agent audio for q1');
    console.log(formatAgentResponseLog('q1', q1Turn.agentTextSnippets, snap.agentAudioChunks));
  } catch (e) {
    q1Turn.notes.push(e instanceof Error ? e.message : String(e));
    report.errors.push(`Turn q1: ${q1Turn.notes[0]}`);
  }
  report.turns.push(q1Turn);
  mainCall.close();

  try {
    phaseRef.current = 'rapid-succession';
    const rapidCall = await ensureOpenCall(null, args, provider, sampleIndex++, phaseRef);
    const rapid = await runRapidSuccessionProbe(rapidCall, args, provider);
    report.telephonyBehaviors.rapidSuccession = rapid.behavior;
    report.turns.push(rapid.turn);
    allEvents.push(...rapid.events);
    console.log(formatAgentResponseLog('rapid-succession', rapid.turn.agentTextSnippets, rapid.turn.agentAudioChunks));
    rapidCall.close();
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    report.errors.push(`Rapid succession probe: ${msg}`);
    report.telephonyBehaviors.rapidSuccession.notes.push(msg);
  }

  try {
    phaseRef.current = 'interrupt-probe';
    const interruptCall = await ensureOpenCall(null, args, provider, sampleIndex++, phaseRef);
    const interrupt = await runInterruptProbe(interruptCall, args, provider);
    report.telephonyBehaviors.interrupt = interrupt.behavior;
    report.turns.push(interrupt.turn);
    syncLegacyInterruptionReport(report, interrupt.behavior);
    allEvents.push(...interrupt.events);
    console.log(
      formatAgentResponseLog('interrupt-probe', interrupt.turn.agentTextSnippets, interrupt.turn.agentAudioChunks),
    );
    interruptCall.close();
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    report.errors.push(`Interrupt probe: ${msg}`);
    report.telephonyBehaviors.interrupt.notes.push(msg);
  }

  const emailSpec = BENCHMARK_CONVERSATION_TURNS.find((t) => t.id === 'email-probe');
  if (emailSpec) {
    try {
      phaseRef.current = 'email-probe';
      const emailCall = await ensureOpenCall(null, args, provider, sampleIndex++, phaseRef);
      logStep('turn: email-probe (fresh session — email timing)');
      const turnStart = Date.now();
      emailCall.tracker.resetTurn();
      const emailTurn = createEmptyBenchmarkTurn({
        turnId: emailSpec.id,
        label: emailSpec.label,
        userPromptText: emailSpec.text,
        startedAtMs: turnStart,
      });
      const pcm8k = downsample16kTo8k(await loadTurnPcm16(args.audioDir, 4));
      await sendTelephonyPcmTurn(emailCall.ws, pcm8k, emailCall.streamSid, emailCall.seqRef, provider, emailCall.tracker);
      const userAudioEndAtMs = emailCall.tracker.getUserAudioEndAtMs();
      await waitForTurnEnd(emailCall.tracker, 60_000, 2000, 'email-probe', {
        requireAgentResponse: true,
        ws: emailCall.ws,
        noResponseGiveUpSec: 20,
      });
      const snap = emailCall.tracker.snapshot();
      Object.assign(emailTurn, snap);
      await applyTelephonyStt('email-probe', emailTurn, emailCall.tracker.drainTelephonyMuLawChunks(), {
        afterMs: userAudioEndAtMs ?? 0,
        strategy: 'last-substantive-after',
      });
      emailTurn.combinedText = emailTurn.agentTextSnippets.join(' ').trim();
      emailTurn.emailMentionDetected = detectEmailMention(emailTurn.combinedText);
      emailTurn.evaluation = evaluateTurnResponse(
        'email-probe',
        emailTurn.agentTextSnippets,
        snap.agentAudioChunks,
      );
      emailTurn.turnEndMs = Date.now() - turnStart;
      report.turns.push(emailTurn);
      allEvents.push(...emailCall.tracker.events);
      console.log(formatAgentResponseLog('email-probe', emailTurn.agentTextSnippets, snap.agentAudioChunks));
      emailCall.close();
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      report.errors.push(`Turn email-probe: ${msg}`);
    }
  }

  report.telephonyBehaviors.emailTiming = evaluateEmailTiming({
    intro: {
      combinedText: report.intro.combinedText,
      firstAgentSignalMs: report.intro.firstAgentSignalMs,
    },
    turns: report.turns,
    audioOnlyChannel: true,
  });

  for (const line of formatTelephonyBehaviorLog(report.telephonyBehaviors)) {
    console.log(line);
  }

  report.events = allEvents;
  return finalizeBenchmarkReport(report);
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const channels: Array<'website' | 'telephony'> =
    args.channel === 'all' ? ['website', 'telephony'] : [args.channel];

  for (const channel of channels) {
    console.log(
      `[model-benchmark] Starting ${channel} benchmark -> ${args.baseUrl}` +
        (channel === 'telephony' ? ` (provider=${args.telephonyProvider})` : ''),
    );
    const report =
      channel === 'website' ? await runWebsiteBenchmark(args) : await runTelephonyBenchmark(args);
    const reportPath = await writeBenchmarkReport(report);
    console.log(benchmarkOutputInstructions(reportPath, report));
  }
}

main().catch((err) => {
  console.error('[model-benchmark] Fatal:', err);
  process.exit(1);
});
