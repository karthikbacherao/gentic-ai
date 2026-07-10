/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * Unit tests — audio file to PCM conversion (P2-U04).
 */

import { describe, expect, it } from 'vitest';

import {
  AUDIO_PCM_SAMPLE_RATE,
  audioFileToPcm,
  buildWavBufferFromPcm,
} from '@/lib/media/audio-file-to-pcm';

describe('audio-file-to-pcm (P2-U04)', () => {
  it('converts 16 kHz mono WAV to PCM with expected byte length', () => {
    const sampleCount = AUDIO_PCM_SAMPLE_RATE / 2;
    const pcm = Buffer.alloc(sampleCount * 2);
    for (let i = 0; i < sampleCount; i += 1) {
      pcm.writeInt16LE(Math.sin((i / sampleCount) * Math.PI * 2) * 16000, i * 2);
    }
    const wav = buildWavBufferFromPcm(pcm, AUDIO_PCM_SAMPLE_RATE, 1);

    const result = audioFileToPcm(wav, 'audio/wav');

    expect(result.sampleRate).toBe(16000);
    expect(result.channels).toBe(1);
    expect(result.pcm.length).toBe(pcm.length);
    expect(result.durationMs).toBeGreaterThanOrEqual(400);
    expect(result.durationMs).toBeLessThanOrEqual(600);
  });

  it('resamples 48 kHz mono WAV down to 16 kHz PCM', () => {
    const sourceRate = 48_000;
    const sampleCount = sourceRate;
    const pcm = Buffer.alloc(sampleCount * 2);
    for (let i = 0; i < sampleCount; i += 1) {
      pcm.writeInt16LE(i % 500, i * 2);
    }
    const wav = buildWavBufferFromPcm(pcm, sourceRate, 1);

    const result = audioFileToPcm(wav, 'audio/wav');

    expect(result.sampleRate).toBe(16000);
    expect(result.pcm.length).toBeGreaterThan(30_000);
    expect(result.pcm.length).toBeLessThan(40_000);
  });

  it('caps audio longer than max duration', () => {
    const seconds = 3;
    const pcm = Buffer.alloc(AUDIO_PCM_SAMPLE_RATE * seconds * 2);
    const wav = buildWavBufferFromPcm(pcm, AUDIO_PCM_SAMPLE_RATE, 1);

    const result = audioFileToPcm(wav, 'audio/wav', { maxDurationSec: 1 });

    expect(result.pcm.length).toBe(AUDIO_PCM_SAMPLE_RATE * 2);
    expect(result.durationMs).toBe(1000);
  });
});
