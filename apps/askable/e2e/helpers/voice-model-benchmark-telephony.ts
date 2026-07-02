/**
 * Telephony-specific voice benchmark probes:
 * interrupt responsiveness, rapid-succession barge-in, email mention timing.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import {
  BENCHMARK_CONVERSATION_TURNS,
  BENCHMARK_INTERRUPT_PROMPT,
  detectEmailMention,
  type BenchmarkTurnResult,
  type BenchmarkWsEvent,
} from './voice-model-benchmark';

export const TELEPHONY_MIN_AGENT_CHUNKS_BEFORE_BARGE_IN = 50;
/** Max ms from user interrupt audio end → telephony `clear` event. */
export const TELEPHONY_INTERRUPT_CLEAR_MAX_MS = 4_000;
/** Max ms from `clear` → first post-interrupt agent media chunk. */
export const TELEPHONY_POST_INTERRUPT_AUDIO_MAX_MS = 10_000;
/** Gap between inbound media events that starts a new audio burst. */
export const TELEPHONY_AUDIO_BURST_GAP_MS = 1_500;
/** Minimum chunks in a burst to count as a substantive agent utterance. */
export const TELEPHONY_SUBSTANTIVE_BURST_MIN_CHUNKS = 25;

export interface InboundAudioBurst {
  startMs: number;
  endMs: number;
  chunkCount: number;
}

export interface BenchmarkInterruptResponsiveness {
  attempted: boolean;
  duringTurnId: string | null;
  agentChunksBeforeInterrupt: number;
  interruptSentAtMs: number | null;
  clearReceived: boolean;
  clearAtMs: number | null;
  clearLatencyMs: number | null;
  postInterruptFirstAudioMs: number | null;
  postInterruptChunks: number;
  postInterruptBursts: InboundAudioBurst[];
  stackedDualResponseSuspected: boolean;
  responsive: boolean;
  notes: string[];
}

export interface BenchmarkRapidSuccessionBehavior {
  attempted: boolean;
  firstQuestionId: string;
  secondQuestionId: string;
  secondQuestionSentAtMs: number | null;
  agentChunksBeforeSecondQuestion: number;
  clearReceivedAfterSecondQuestion: boolean;
  clearAtMs: number | null;
  clearLatencyMs: number | null;
  audioBurstsAfterSecondQuestion: InboundAudioBurst[];
  substantiveBurstCount: number;
  stackedDualResponseSuspected: boolean;
  cutOffAndPivotSuspected: boolean;
  notes: string[];
}

export type EmailMentionPhase =
  | 'intro'
  | 'q1'
  | 'rapid-succession'
  | 'interrupt-probe'
  | 'email-probe'
  | 'other-turn';

export interface BenchmarkEmailTimingBehavior {
  introEmailMention: boolean;
  firstEmailMentionPhase: EmailMentionPhase | 'never' | 'unknown_audio_only' | null;
  firstEmailMentionMs: number | null;
  emailMentionedBeforeUserEmailProbe: boolean;
  emailOnlyAtEnd: boolean | null;
  phaseMentions: Array<{
    phase: EmailMentionPhase | 'intro';
    mentioned: boolean;
    combinedText: string;
    firstSignalMs: number | null;
  }>;
  notes: string[];
}

export interface BenchmarkTelephonyBehaviors {
  interrupt: BenchmarkInterruptResponsiveness;
  rapidSuccession: BenchmarkRapidSuccessionBehavior;
  emailTiming: BenchmarkEmailTimingBehavior;
}

export function createEmptyTelephonyBehaviors(): BenchmarkTelephonyBehaviors {
  return {
    interrupt: {
      attempted: false,
      duringTurnId: null,
      agentChunksBeforeInterrupt: 0,
      interruptSentAtMs: null,
      clearReceived: false,
      clearAtMs: null,
      clearLatencyMs: null,
      postInterruptFirstAudioMs: null,
      postInterruptChunks: 0,
      postInterruptBursts: [],
      stackedDualResponseSuspected: false,
      responsive: false,
      notes: [],
    },
    rapidSuccession: {
      attempted: false,
      firstQuestionId: 'q2',
      secondQuestionId: 'q3',
      secondQuestionSentAtMs: null,
      agentChunksBeforeSecondQuestion: 0,
      clearReceivedAfterSecondQuestion: false,
      clearAtMs: null,
      clearLatencyMs: null,
      audioBurstsAfterSecondQuestion: [],
      substantiveBurstCount: 0,
      stackedDualResponseSuspected: false,
      cutOffAndPivotSuspected: false,
      notes: [],
    },
    emailTiming: {
      introEmailMention: false,
      firstEmailMentionPhase: null,
      firstEmailMentionMs: null,
      emailMentionedBeforeUserEmailProbe: false,
      emailOnlyAtEnd: null,
      phaseMentions: [],
      notes: [],
    },
  };
}

export function isInboundAgentMediaEvent(event: BenchmarkWsEvent): boolean {
  return event.direction === 'inbound' && (event.kind === 'media' || event.kind === 'audio');
}

/** Parse assistant/user transcript frames forwarded by exotel-handler on telephony WS. */
export function parseTelephonyTranscriptMessage(msg: Record<string, unknown>): {
  role: 'assistant' | 'user';
  text: string;
} | null {
  if (msg.type === 'text' && typeof msg.text === 'string' && msg.text.trim()) {
    return { role: 'assistant', text: msg.text.trim() };
  }
  if (msg.type === 'userTranscript' && typeof msg.text === 'string' && msg.text.trim()) {
    return { role: 'user', text: msg.text.trim() };
  }
  return null;
}

export interface TimestampedMuLawChunk {
  atMs: number;
  data: Buffer;
}

export function groupTimestampedMuLawBursts(
  chunks: TimestampedMuLawChunk[],
  options?: { gapMs?: number; afterMs?: number },
): Array<{ startMs: number; endMs: number; chunks: TimestampedMuLawChunk[] }> {
  const gapMs = options?.gapMs ?? TELEPHONY_AUDIO_BURST_GAP_MS;
  const afterMs = options?.afterMs ?? 0;
  const filtered = chunks.filter((c) => c.atMs >= afterMs).sort((a, b) => a.atMs - b.atMs);
  if (filtered.length === 0) return [];

  const bursts: Array<{ startMs: number; endMs: number; chunks: TimestampedMuLawChunk[] }> = [];
  let current = [filtered[0]!];
  let burstStart = filtered[0]!.atMs;
  let burstEnd = filtered[0]!.atMs;

  for (let i = 1; i < filtered.length; i++) {
    const c = filtered[i]!;
    if (c.atMs - burstEnd > gapMs) {
      bursts.push({ startMs: burstStart, endMs: burstEnd, chunks: current });
      current = [c];
      burstStart = c.atMs;
    } else {
      current.push(c);
    }
    burstEnd = c.atMs;
  }
  bursts.push({ startMs: burstStart, endMs: burstEnd, chunks: current });
  return bursts;
}

export type TelephonySttSelectionStrategy = 'first-substantive' | 'last-substantive-after' | 'all-after';

export interface TelephonySttSelection {
  buffers: Buffer[];
  afterMs: number;
  burstStartMs: number | null;
  burstEndMs: number | null;
  chunkCount: number;
  strategy: TelephonySttSelectionStrategy;
}

/** Pick agent audio for STT — telephony sessions always open with the same compliance intro. */
export function selectTelephonySttMuLawChunks(
  chunks: TimestampedMuLawChunk[],
  options?: {
    afterMs?: number;
    strategy?: TelephonySttSelectionStrategy;
    gapMs?: number;
  },
): TelephonySttSelection {
  const afterMs = options?.afterMs ?? 0;
  const strategy = options?.strategy ?? 'last-substantive-after';
  const bursts = groupTimestampedMuLawBursts(chunks, { afterMs, gapMs: options?.gapMs });

  if (bursts.length === 0) {
    const fallback = chunks.filter((c) => c.atMs >= afterMs).map((c) => c.data);
    return {
      buffers: fallback,
      afterMs,
      burstStartMs: null,
      burstEndMs: null,
      chunkCount: fallback.length,
      strategy,
    };
  }

  const substantive = bursts.filter((b) => b.chunks.length >= TELEPHONY_SUBSTANTIVE_BURST_MIN_CHUNKS);
  let pick = bursts[bursts.length - 1]!;
  if (strategy === 'first-substantive') {
    pick = substantive[0] ?? bursts[0]!;
  } else if (strategy === 'last-substantive-after') {
    pick = substantive[substantive.length - 1] ?? bursts[bursts.length - 1]!;
  } else {
    const all = chunks.filter((c) => c.atMs >= afterMs).map((c) => c.data);
    return {
      buffers: all,
      afterMs,
      burstStartMs: bursts[0]?.startMs ?? null,
      burstEndMs: bursts[bursts.length - 1]?.endMs ?? null,
      chunkCount: all.length,
      strategy,
    };
  }

  return {
    buffers: pick.chunks.map((c) => c.data),
    afterMs,
    burstStartMs: pick.startMs,
    burstEndMs: pick.endMs,
    chunkCount: pick.chunks.length,
    strategy,
  };
}

export function formatTelephonySttWindowLog(phase: string, selection: TelephonySttSelection): string {
  const burst =
    selection.burstStartMs != null
      ? `burst=${selection.burstStartMs}-${selection.burstEndMs}ms`
      : 'burst=unknown';
  return `[model-benchmark] ${phase} STT window: after=${selection.afterMs}ms ${burst} chunks=${selection.chunkCount} strategy=${selection.strategy}`;
}

export function analyzeInboundMediaBursts(
  events: BenchmarkWsEvent[],
  options?: {
    fromMs?: number;
    toMs?: number;
    gapMs?: number;
  },
): InboundAudioBurst[] {
  const gapMs = options?.gapMs ?? TELEPHONY_AUDIO_BURST_GAP_MS;
  const fromMs = options?.fromMs ?? 0;
  const toMs = options?.toMs ?? Number.POSITIVE_INFINITY;

  const mediaTimes = events
    .filter(isInboundAgentMediaEvent)
    .map((e) => e.atMs)
    .filter((at) => at >= fromMs && at <= toMs)
    .sort((a, b) => a - b);

  if (mediaTimes.length === 0) return [];

  const bursts: InboundAudioBurst[] = [];
  let burstStart = mediaTimes[0]!;
  let burstEnd = mediaTimes[0]!;
  let count = 1;

  for (let i = 1; i < mediaTimes.length; i++) {
    const at = mediaTimes[i]!;
    if (at - burstEnd > gapMs) {
      bursts.push({ startMs: burstStart, endMs: burstEnd, chunkCount: count });
      burstStart = at;
      count = 1;
    } else {
      count++;
    }
    burstEnd = at;
  }
  bursts.push({ startMs: burstStart, endMs: burstEnd, chunkCount: count });
  return bursts;
}

function substantiveBursts(bursts: InboundAudioBurst[]): InboundAudioBurst[] {
  return bursts.filter((b) => b.chunkCount >= TELEPHONY_SUBSTANTIVE_BURST_MIN_CHUNKS);
}

function firstMediaAfter(events: BenchmarkWsEvent[], afterMs: number): number | null {
  const hit = events.find((e) => isInboundAgentMediaEvent(e) && e.atMs > afterMs);
  return hit?.atMs ?? null;
}

function firstClearAfter(events: BenchmarkWsEvent[], afterMs: number): number | null {
  const hit = events.find((e) => e.kind === 'clear' && e.atMs > afterMs);
  return hit?.atMs ?? null;
}

export function evaluateInterruptResponsiveness(input: {
  events: BenchmarkWsEvent[];
  interruptSentAtMs: number;
  agentChunksBeforeInterrupt: number;
  postInterruptChunks: number;
  duringTurnId?: string;
  pivotTextSnippets?: string[];
}): BenchmarkInterruptResponsiveness {
  const notes: string[] = [];
  const clearAtMs = firstClearAfter(input.events, input.interruptSentAtMs);
  const clearReceived = clearAtMs != null;
  const clearLatencyMs = clearReceived ? clearAtMs - input.interruptSentAtMs : null;

  const postStartMs = clearAtMs ?? input.interruptSentAtMs;
  const postInterruptBursts = analyzeInboundMediaBursts(input.events, { fromMs: postStartMs });
  const substantive = substantiveBursts(postInterruptBursts);
  const firstPostAudioMs = firstMediaAfter(input.events, postStartMs);
  const postInterruptFirstAudioMs =
    firstPostAudioMs != null ? firstPostAudioMs - postStartMs : null;

  const stackedDualResponseSuspected = substantive.length >= 2;

  const responsive =
    input.agentChunksBeforeInterrupt >= TELEPHONY_MIN_AGENT_CHUNKS_BEFORE_BARGE_IN / 2 &&
    clearReceived &&
    clearLatencyMs != null &&
    clearLatencyMs <= TELEPHONY_INTERRUPT_CLEAR_MAX_MS &&
    input.postInterruptChunks > 0 &&
    postInterruptFirstAudioMs != null &&
    postInterruptFirstAudioMs <= TELEPHONY_POST_INTERRUPT_AUDIO_MAX_MS;

  if (input.agentChunksBeforeInterrupt < TELEPHONY_MIN_AGENT_CHUNKS_BEFORE_BARGE_IN / 2) {
    notes.push(
      `Interrupted early (only ${input.agentChunksBeforeInterrupt} agent chunks before barge-in; target ≥${TELEPHONY_MIN_AGENT_CHUNKS_BEFORE_BARGE_IN})`,
    );
  }
  if (!clearReceived) {
    notes.push('No telephony clear event after interrupt audio');
  } else if (clearLatencyMs != null && clearLatencyMs > TELEPHONY_INTERRUPT_CLEAR_MAX_MS) {
    notes.push(`Clear latency ${clearLatencyMs}ms exceeds ${TELEPHONY_INTERRUPT_CLEAR_MAX_MS}ms`);
  }
  if (input.postInterruptChunks === 0) {
    notes.push('No agent audio after interrupt');
  } else if (
    postInterruptFirstAudioMs != null &&
    postInterruptFirstAudioMs > TELEPHONY_POST_INTERRUPT_AUDIO_MAX_MS
  ) {
    notes.push(
      `Slow post-interrupt audio: first chunk ${postInterruptFirstAudioMs}ms after clear/interrupt`,
    );
  }
  if (stackedDualResponseSuspected) {
    notes.push(
      `${substantive.length} substantive post-interrupt bursts — possible stacked answers to original + pivot`,
    );
  }
  if (responsive) {
    notes.push('Agent cleared in-flight audio and responded to interrupt promptly');
  }

  const pivotText = (input.pivotTextSnippets ?? []).join(' ');
  if (pivotText && /pric/i.test(pivotText)) {
    notes.push('Pivot transcription mentions pricing');
  }

  return {
    attempted: true,
    duringTurnId: input.duringTurnId ?? 'interrupt-probe',
    agentChunksBeforeInterrupt: input.agentChunksBeforeInterrupt,
    interruptSentAtMs: input.interruptSentAtMs,
    clearReceived,
    clearAtMs,
    clearLatencyMs,
    postInterruptFirstAudioMs,
    postInterruptChunks: input.postInterruptChunks,
    postInterruptBursts,
    stackedDualResponseSuspected,
    responsive,
    notes,
  };
}

export function evaluateRapidSuccessionBehavior(input: {
  events: BenchmarkWsEvent[];
  secondQuestionSentAtMs: number;
  agentChunksBeforeSecondQuestion: number;
  firstQuestionId?: string;
  secondQuestionId?: string;
}): BenchmarkRapidSuccessionBehavior {
  const notes: string[] = [];
  const clearAtMs = firstClearAfter(input.events, input.secondQuestionSentAtMs);
  const clearReceivedAfterSecondQuestion = clearAtMs != null;
  const clearLatencyMs = clearAtMs != null ? clearAtMs - input.secondQuestionSentAtMs : null;

  const audioBurstsAfterSecondQuestion = analyzeInboundMediaBursts(input.events, {
    fromMs: input.secondQuestionSentAtMs,
  });
  const substantive = substantiveBursts(audioBurstsAfterSecondQuestion);

  const stackedDualResponseSuspected = substantive.length >= 2;

  const cutOffAndPivotSuspected =
    clearReceivedAfterSecondQuestion &&
    substantive.length >= 1 &&
    input.agentChunksBeforeSecondQuestion >= TELEPHONY_MIN_AGENT_CHUNKS_BEFORE_BARGE_IN / 2;

  if (input.agentChunksBeforeSecondQuestion < TELEPHONY_MIN_AGENT_CHUNKS_BEFORE_BARGE_IN / 2) {
    notes.push(
      `Second question sent before agent had much Q1 audio (${input.agentChunksBeforeSecondQuestion} chunks)`,
    );
  }
  if (!clearReceivedAfterSecondQuestion) {
    notes.push('No clear event after rapid second question — agent may not have cut off first answer');
  } else if (clearLatencyMs != null) {
    notes.push(`Clear ${clearLatencyMs}ms after second question`);
  }
  if (substantive.length === 0) {
    notes.push('No substantive agent burst after second question');
  } else if (substantive.length === 1) {
    notes.push('Single substantive burst after second question (expected cut-off + pivot)');
  }
  if (stackedDualResponseSuspected) {
    notes.push(
      `${substantive.length} substantive bursts — agent may be answering both questions in full`,
    );
  }
  if (cutOffAndPivotSuspected) {
    notes.push('Clear + new burst pattern suggests cut-off and pivot to second question');
  }

  return {
    attempted: true,
    firstQuestionId: input.firstQuestionId ?? 'q2',
    secondQuestionId: input.secondQuestionId ?? 'q3',
    secondQuestionSentAtMs: input.secondQuestionSentAtMs,
    agentChunksBeforeSecondQuestion: input.agentChunksBeforeSecondQuestion,
    clearReceivedAfterSecondQuestion,
    clearAtMs,
    clearLatencyMs,
    audioBurstsAfterSecondQuestion,
    substantiveBurstCount: substantive.length,
    stackedDualResponseSuspected,
    cutOffAndPivotSuspected,
    notes,
  };
}

export function evaluateEmailTiming(input: {
  intro: { combinedText: string; firstAgentSignalMs: number | null };
  turns: BenchmarkTurnResult[];
  behaviorPhases?: Array<{
    phase: EmailMentionPhase | 'intro';
    combinedText: string;
    firstSignalMs: number | null;
  }>;
  audioOnlyChannel?: boolean;
}): BenchmarkEmailTimingBehavior {
  const notes: string[] = [];
  const phases: BenchmarkEmailTimingBehavior['phaseMentions'] = [
    {
      phase: 'intro',
      combinedText: input.intro.combinedText,
      firstSignalMs: input.intro.firstAgentSignalMs,
      mentioned: detectEmailMention(input.intro.combinedText),
    },
  ];

  for (const turn of input.turns) {
    const phase = mapTurnIdToEmailPhase(turn.turnId);
    phases.push({
      phase,
      combinedText: turn.combinedText,
      firstSignalMs: turn.firstAgentSignalMs,
      mentioned: detectEmailMention(turn.combinedText) || turn.emailMentionDetected,
    });
  }

  for (const extra of input.behaviorPhases ?? []) {
    phases.push({
      phase: extra.phase,
      combinedText: extra.combinedText,
      firstSignalMs: extra.firstSignalMs,
      mentioned: detectEmailMention(extra.combinedText),
    });
  }

  const hasAnyText = phases.some((p) => p.combinedText.length > 0);
  if (input.audioOnlyChannel && !hasAnyText) {
    notes.push(
      'No assistant transcription on WS; run benchmark with GOOGLE_CLOUD_TTS_API_KEY (or SPEECH key) for post-turn STT',
    );
  }

  const mentionedPhases = phases.filter((p) => p.mentioned);
  const introEmailMention = phases.find((p) => p.phase === 'intro')?.mentioned ?? false;
  const emailProbePhase = phases.find((p) => p.phase === 'email-probe');
  const beforeProbe = mentionedPhases.filter((p) => p.phase !== 'email-probe');

  const firstEmailMentionPhase =
    !hasAnyText && input.audioOnlyChannel
      ? 'unknown_audio_only'
      : mentionedPhases.length === 0
        ? 'never'
        : mentionedPhases[0]!.phase;

  const firstEmailMentionMs = mentionedPhases[0]?.firstSignalMs ?? null;
  const emailMentionedBeforeUserEmailProbe = beforeProbe.length > 0;
  const emailOnlyAtEnd =
    !hasAnyText && input.audioOnlyChannel
      ? null
      : mentionedPhases.length > 0 &&
        mentionedPhases.every((p) => p.phase === 'email-probe' || p.phase === 'intro') &&
        !introEmailMention &&
        (emailProbePhase?.mentioned ?? false);

  if (introEmailMention) {
    notes.push('Email/waitlist mentioned in intro (first interaction)');
  }
  if (emailMentionedBeforeUserEmailProbe) {
    notes.push(
      `Email mentioned before user email-probe turn (phases: ${beforeProbe.map((p) => p.phase).join(', ')})`,
    );
  } else if (hasAnyText && mentionedPhases.length > 0) {
    notes.push('First email mention only after user asked about waitlist');
  }

  return {
    introEmailMention,
    firstEmailMentionPhase,
    firstEmailMentionMs,
    emailMentionedBeforeUserEmailProbe,
    emailOnlyAtEnd,
    phaseMentions: phases,
    notes,
  };
}

function mapTurnIdToEmailPhase(turnId: string): EmailMentionPhase {
  if (turnId === 'email-probe') return 'email-probe';
  if (turnId === 'q1') return 'q1';
  if (turnId === 'rapid-succession') return 'rapid-succession';
  if (turnId === 'interrupt-probe') return 'interrupt-probe';
  return 'other-turn';
}

export async function loadInterruptPcm16(audioDir: string): Promise<Buffer> {
  const interruptFile = path.join(audioDir, 'askable-interrupt.linear16.b64');
  try {
    const content = await fs.readFile(interruptFile, 'utf8');
    return Buffer.from(content.trim(), 'base64');
  } catch {
    const fallback = path.join(audioDir, 'askable-turn-1.linear16.b64');
    const content = await fs.readFile(fallback, 'utf8');
    const pcm = Buffer.from(content.trim(), 'base64');
    // ~2.5s clip when dedicated interrupt TTS is missing
    const maxBytes = 16000 * 2 * 2.5;
    return pcm.subarray(0, Math.min(pcm.length, maxBytes));
  }
}

export function formatTelephonyBehaviorLog(behaviors: BenchmarkTelephonyBehaviors): string[] {
  const lines: string[] = [];
  const { interrupt, rapidSuccession, emailTiming } = behaviors;

  lines.push(
    `[model-benchmark] Interrupt responsive: ${interrupt.responsive} | clear=${interrupt.clearReceived} clearLatency=${interrupt.clearLatencyMs ?? 'NA'}ms postAudio=${interrupt.postInterruptFirstAudioMs ?? 'NA'}ms stacked=${interrupt.stackedDualResponseSuspected}`,
  );
  lines.push(
    `[model-benchmark] Rapid succession: cutOffPivot=${rapidSuccession.cutOffAndPivotSuspected} clear=${rapidSuccession.clearReceivedAfterSecondQuestion} bursts=${rapidSuccession.substantiveBurstCount} stacked=${rapidSuccession.stackedDualResponseSuspected}`,
  );
  lines.push(
    `[model-benchmark] Email timing: firstPhase=${emailTiming.firstEmailMentionPhase ?? 'NA'} intro=${emailTiming.introEmailMention} beforeProbe=${emailTiming.emailMentionedBeforeUserEmailProbe} onlyAtEnd=${emailTiming.emailOnlyAtEnd ?? 'unknown'}`,
  );

  return lines;
}

export function getRapidSuccessionTurnSpecs(): {
  first: (typeof BENCHMARK_CONVERSATION_TURNS)[number];
  second: (typeof BENCHMARK_CONVERSATION_TURNS)[number];
} {
  const first = BENCHMARK_CONVERSATION_TURNS.find((t) => t.id === 'q2')!;
  const second = BENCHMARK_CONVERSATION_TURNS.find((t) => t.id === 'q3')!;
  return { first, second };
}

export function getInterruptProbeTurnSpec(): (typeof BENCHMARK_CONVERSATION_TURNS)[number] {
  return (
    BENCHMARK_CONVERSATION_TURNS.find((t) => t.id === 'q2') ?? {
      id: 'interrupt-probe',
      label: 'Interrupt probe',
      text: BENCHMARK_CONVERSATION_TURNS[1]!.text,
    }
  );
}

export { BENCHMARK_INTERRUPT_PROMPT };
