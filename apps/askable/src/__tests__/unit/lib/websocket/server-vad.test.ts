/**
 * Unit tests for server-side VAD activity markers (manual Gemini Live VAD).
 */
import { describe, it, expect, vi } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const { createServerVad } = require('../../../../lib/websocket/server-vad.js');

/** Tiny silent PCM16 frame (~100ms at 16kHz). */
function silentPcmBase64(samples = 1600) {
  return Buffer.alloc(samples * 2, 0).toString('base64');
}

/** Loud PCM16 frame. */
function loudPcmBase64(samples = 1600) {
  const buf = Buffer.alloc(samples * 2);
  for (let i = 0; i < samples; i++) {
    buf.writeInt16LE(12000, i * 2);
  }
  return buf.toString('base64');
}

describe('createServerVad (manual activity markers)', () => {
  it('emits activityStart after speech debounce, then activityEnd without audioStreamEnd', async () => {
    const vad = createServerVad({
      startDebounceMs: 100,
      minSilenceMs: 200,
      frameDurationMs: 100,
      startAbsThreshold: 0.01,
      continueAbsThreshold: 0.005,
      startNoiseMultiplier: 1.1,
      continueNoiseMultiplier: 1.1,
      logger: { debug: vi.fn() },
      sessionId: 'test',
    });

    const startEmits = [];
    // Feed loud frames until activity starts
    for (let i = 0; i < 5; i++) {
      const res = await vad.updateFromBase64Chunk(loudPcmBase64());
      startEmits.push(...res.emit);
      if (res.shouldForward) break;
    }
    expect(startEmits.some((m) => m.realtimeInput?.activityStart)).toBe(true);
    expect(startEmits.some((m) => m.realtimeInput?.audioStreamEnd)).toBe(false);

    const endEmits = [];
    for (let i = 0; i < 5; i++) {
      const res = await vad.updateFromBase64Chunk(silentPcmBase64());
      endEmits.push(...res.emit);
    }
    expect(endEmits.some((m) => m.realtimeInput?.activityEnd)).toBe(true);
    expect(endEmits.some((m) => m.realtimeInput?.audioStreamEnd)).toBe(false);
  });
});
