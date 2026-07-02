/**
 * Playwright helpers for website voice model benchmark (audio over widget WebSocket).
 */

import type { Page } from '@playwright/test';
import fs from 'node:fs/promises';
import path from 'node:path';
import { buildWebsiteWebSocketBenchmarkInitScript, combineAgentText } from './voice-model-benchmark';
import { enrichAgentTextWithStt } from './voice-model-benchmark-stt';

const AUDIO_DIR = path.resolve(
  process.cwd(),
  'scripts/perf/audio/askable-questions',
);

export async function loadTurnAudioBase64(turnIndex: number): Promise<string> {
  const file = path.join(AUDIO_DIR, `askable-turn-${turnIndex}.linear16.b64`);
  return (await fs.readFile(file, 'utf8')).trim();
}

/** Load interrupt pivot clip (`askable-interrupt.linear16.b64` or truncated turn 1). */
export async function loadInterruptAudioBase64(): Promise<string> {
  const interruptFile = path.join(AUDIO_DIR, 'askable-interrupt.linear16.b64');
  try {
    return (await fs.readFile(interruptFile, 'utf8')).trim();
  } catch {
    const pcm = Buffer.from((await loadTurnAudioBase64(1)), 'base64');
    const maxBytes = 16000 * 2 * 2.5;
    return pcm.subarray(0, Math.min(pcm.length, maxBytes)).toString('base64');
  }
}

export async function sendWebsiteWsAudioBase64(
  page: Page,
  wsUrl: string,
  audioBase64: string,
): Promise<void> {
  await page.evaluate(
    async ({ url, audioData }: { url: string; audioData: string }) => {
      const list =
        (window as unknown as { __askableTestWSInstances?: Array<{ url: string; instance: WebSocket }> })
          .__askableTestWSInstances ?? [];
      let ws: WebSocket | null =
        (window as unknown as { __askableTestWSInstance?: WebSocket }).__askableTestWSInstance ?? null;
      if (!ws || ws.readyState !== WebSocket.OPEN) {
        for (const inst of list) {
          if (inst.instance?.readyState === WebSocket.OPEN && inst.url.includes(url.split('?')[0])) {
            ws = inst.instance;
            break;
          }
        }
      }
      if (!ws || ws.readyState !== WebSocket.OPEN) {
        throw new Error('Benchmark WebSocket not open');
      }

      const bench = (window as unknown as { __askableVoiceBenchmark?: { resetTurn: () => void } })
        .__askableVoiceBenchmark;
      bench?.resetTurn?.();
      (bench as { turnFirstAgentMs?: number | null }).turnFirstAgentMs = null;

      const binaryString = atob(audioData);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) bytes[i] = binaryString.charCodeAt(i);
      const pcm16 = new Int16Array(bytes.buffer);
      const chunkSize = 3200;
      for (let offset = 0; offset < pcm16.length; offset += chunkSize) {
        const chunk = pcm16.subarray(offset, Math.min(offset + chunkSize, pcm16.length));
        const chunkBytes = new Uint8Array(chunk.buffer, chunk.byteOffset, chunk.byteLength);
        let binary = '';
        for (let i = 0; i < chunkBytes.length; i++) binary += String.fromCharCode(chunkBytes[i]);
        ws.send(JSON.stringify({ type: 'audio', audio: btoa(binary) }));
        await new Promise((r) => setTimeout(r, 50));
      }
      ws.send(JSON.stringify({ type: 'audioStreamEnd' }));
    },
    { url: wsUrl, audioData: audioBase64 },
  );
}

export async function readWebsiteBenchmarkSnapshot(page: Page): Promise<{
  events: Array<{ atMs: number; direction: string; kind: string; summary: string }>;
  counters: Record<string, number>;
  turnSnapshot: {
    firstAgentSignalMs: number | null;
    agentAudioChunks: number;
    agentTextSnippets: string[];
    interruptedReceived: boolean;
  };
}> {
  return page.evaluate(() => {
    const bench = (window as unknown as {
      __askableVoiceBenchmark?: {
        events: unknown[];
        counters: Record<string, number>;
        snapshotTurn: () => unknown;
      };
    }).__askableVoiceBenchmark;
    if (!bench) {
      return {
        events: [],
        counters: {},
        turnSnapshot: {
          firstAgentSignalMs: null,
          agentAudioChunks: 0,
          agentTextSnippets: [],
          interruptedReceived: false,
        },
      };
    }
    return {
      events: bench.events as Array<{ atMs: number; direction: string; kind: string; summary: string }>,
      counters: bench.counters,
      turnSnapshot: bench.snapshotTurn() as {
        firstAgentSignalMs: number | null;
        agentAudioChunks: number;
        agentTextSnippets: string[];
        interruptedReceived: boolean;
      },
    };
  });
}

export async function readWebsiteTurnAgentAudioPcm16(page: Page): Promise<Buffer[]> {
  const chunks = await page.evaluate(() => {
    const bench = (window as unknown as { __askableVoiceBenchmark?: { turnAgentAudioB64?: string[] } })
      .__askableVoiceBenchmark;
    return bench?.turnAgentAudioB64 ?? [];
  });
  return chunks.map((b64) => Buffer.from(b64, 'base64'));
}

export async function applyWebsiteTurnStt(
  phase: string,
  turn: {
    agentTextSnippets: string[];
    combinedText: string;
    agentAudioChunks: number;
    notes: string[];
  },
  pcmChunks: Buffer[],
): Promise<void> {
  const enriched = await enrichAgentTextWithStt({
    phase,
    agentTextSnippets: turn.agentTextSnippets,
    agentAudioChunkCount: turn.agentAudioChunks,
    websitePcm16Chunks: pcmChunks,
  });
  if (enriched.logLine) console.log(enriched.logLine);
  if (enriched.snippets.length > 0) {
    turn.agentTextSnippets = enriched.snippets;
    turn.combinedText = enriched.snippets.join(' ').trim();
  }
  if (enriched.sttNote) turn.notes.push(enriched.sttNote);
}

export async function getHomepageVoiceStatusText(page: Page): Promise<string> {
  return page.evaluate(() => document.body?.innerText ?? '');
}

/** Register benchmark WebSocket hooks on the live page (post-load, before voice WS connects). */
export async function injectWebsiteVoiceBenchmarkHooks(page: Page): Promise<void> {
  const script = buildWebsiteWebSocketBenchmarkInitScript();
  await page.evaluate((content) => {
    // eslint-disable-next-line no-new-func
    new Function(content)();
  }, script);
}

/**
 * @deprecated Prefer injectWebsiteVoiceBenchmarkHooks after navigation — pre-load addInitScript
 * can interfere with homepage React hydration on production.
 */
export async function installWebsiteVoiceBenchmarkPageHooks(page: Page): Promise<void> {
  await injectWebsiteVoiceBenchmarkHooks(page);
}

export async function waitForAgentSpeakingOrListening(
  page: Page,
  timeoutMs: number,
): Promise<'speaking' | 'listening' | 'timeout'> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const text = await getHomepageVoiceStatusText(page);
    if (/agent speaking|speaking/i.test(text)) return 'speaking';
    if (/listening|thinking/i.test(text)) return 'listening';
    await page.waitForTimeout(400);
  }
  return 'timeout';
}

export async function waitForTurnAgentActivity(
  page: Page,
  options: { minAudioChunks?: number; timeoutMs: number; logLabel?: string },
): Promise<boolean> {
  const minChunks = options.minAudioChunks ?? 1;
  const label = options.logLabel ?? 'agent activity';
  const start = Date.now();
  let lastLoggedSec = -1;
  while (Date.now() - start < options.timeoutMs) {
    const snap = await readWebsiteBenchmarkSnapshot(page);
    const chunks = snap.turnSnapshot.agentAudioChunks ?? 0;
    const texts = snap.turnSnapshot.agentTextSnippets?.length ?? 0;
    const combined = combineAgentText(snap.turnSnapshot.agentTextSnippets ?? []) || '(none)';
    const elapsedSec = Math.floor((Date.now() - start) / 1000);
    if (elapsedSec >= 8 && elapsedSec % 8 === 0 && elapsedSec !== lastLoggedSec) {
      lastLoggedSec = elapsedSec;
      console.log(
        `[model-benchmark] +${elapsedSec}s waiting for ${label} — audioChunks=${chunks} textSnippets=${texts} text=${JSON.stringify(combined)}`,
      );
    }
    if (chunks >= minChunks) return true;
    if (texts > 0) return true;
    await page.waitForTimeout(300);
  }
  console.log(`[model-benchmark] timeout waiting for ${label} (${options.timeoutMs}ms)`);
  return false;
}

export async function waitForTurnQuiet(
  page: Page,
  options: { quietMs: number; timeoutMs: number; logLabel?: string },
): Promise<'quiet' | 'timeout'> {
  let lastActivity = Date.now();
  const start = Date.now();
  let lastChunks = 0;
  let lastTexts = 0;
  const label = options.logLabel ?? 'turn quiet';
  let lastLoggedSec = -1;
  while (Date.now() - start < options.timeoutMs) {
    const snap = await readWebsiteBenchmarkSnapshot(page);
    const chunks = snap.turnSnapshot.agentAudioChunks ?? 0;
    const texts = snap.turnSnapshot.agentTextSnippets?.length ?? 0;
    const elapsedSec = Math.floor((Date.now() - start) / 1000);
    if (elapsedSec >= 8 && elapsedSec % 8 === 0 && elapsedSec !== lastLoggedSec) {
      lastLoggedSec = elapsedSec;
      const combined = combineAgentText(snap.turnSnapshot.agentTextSnippets ?? []) || '(none)';
      console.log(
        `[model-benchmark] +${elapsedSec}s waiting for ${label} — audioChunks=${chunks} textSnippets=${texts} stableFor=${Date.now() - lastActivity}ms text=${JSON.stringify(combined)}`,
      );
    }
    if (chunks > lastChunks || texts > lastTexts) {
      lastActivity = Date.now();
      lastChunks = chunks;
      lastTexts = texts;
    }
    if (Date.now() - lastActivity >= options.quietMs) return 'quiet';
    await page.waitForTimeout(200);
  }
  console.log(`[model-benchmark] timeout waiting for ${label} (${options.timeoutMs}ms)`);
  return 'timeout';
}
