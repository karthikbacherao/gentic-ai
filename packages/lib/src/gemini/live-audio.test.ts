import { describe, expect, it, vi } from 'vitest';
import {
  base64ToBytes,
  base64Pcm16ToFloat32,
  blobToBase64,
  bytesToBase64,
  playBase64Pcm16Chunk,
} from './live-audio';

describe('live-audio helpers', () => {
  it('round-trips bytes through base64, including buffers larger than one chunk', () => {
    const bytes = new Uint8Array(0x8000 * 3 + 17).map((_, i) => i % 251);
    expect(Array.from(base64ToBytes(bytesToBase64(bytes)))).toEqual(Array.from(bytes));
  });

  it('blobToBase64 encodes blob contents', async () => {
    const blob = new Blob([new Uint8Array([1, 2, 3, 250])]);
    expect(Array.from(base64ToBytes(await blobToBase64(blob)))).toEqual([1, 2, 3, 250]);
  });

  it('decodes little-endian PCM16 to float samples in [-1, 1]', () => {
    // samples: 0, 16384 (0.5), -32768 (-1), 32767 (~1)
    const pcm = new Int16Array([0, 16384, -32768, 32767]);
    const base64 = bytesToBase64(new Uint8Array(pcm.buffer));

    const floats = base64Pcm16ToFloat32(base64);

    expect(floats.length).toBe(4);
    expect(floats[0]).toBe(0);
    expect(floats[1]).toBeCloseTo(0.5, 5);
    expect(floats[2]).toBe(-1);
    expect(floats[3]).toBeCloseTo(32767 / 32768, 5);
  });

  it('ignores a trailing odd byte instead of throwing', () => {
    expect(base64Pcm16ToFloat32(bytesToBase64(new Uint8Array([1, 0, 2]))).length).toBe(1);
  });

  it('schedules gapless playback and reports the next start time', () => {
    const channel = new Float32Array(2);
    const source = { buffer: null as unknown, connect: vi.fn(), start: vi.fn(), addEventListener: vi.fn() };
    const context = {
      currentTime: 1,
      createBuffer: vi.fn().mockReturnValue({ duration: 0.5, getChannelData: () => channel }),
      createBufferSource: vi.fn().mockReturnValue(source),
    } as unknown as AudioContext;
    const base64 = bytesToBase64(new Uint8Array(new Int16Array([16384, -16384]).buffer));

    const played = playBase64Pcm16Chunk({
      context,
      outputNode: {} as AudioNode,
      base64,
      startTime: 0.25, // earlier than currentTime => clamps to currentTime
    });

    expect(source.start).toHaveBeenCalledWith(1);
    expect(played.nextStartTime).toBe(1.5);
    expect(played.sampleCount).toBe(2);
    expect(Array.from(channel)).toEqual([0.5, -0.5]);
  });
});
