/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module askable/media/audio-file-to-pcm
 *
 * Decode attachment audio to 16 kHz mono PCM for Gemini Live API forwarding.
 */

export const AUDIO_PCM_SAMPLE_RATE = 16000;
export const DEFAULT_MAX_AUDIO_DURATION_SEC = 60;

export type AudioToPcmResult = {
  pcm: Buffer;
  sampleRate: typeof AUDIO_PCM_SAMPLE_RATE;
  durationMs: number;
  channels: 1;
};

export type AudioToPcmOptions = {
  maxDurationSec?: number;
};

type WavPcmChunk = {
  pcm: Buffer;
  sampleRate: number;
  channels: number;
  bitsPerSample: number;
};

export function audioFileToPcm(
  buffer: Buffer,
  mimeType: string,
  options: AudioToPcmOptions = {},
): AudioToPcmResult {
  const normalized = mimeType.trim().toLowerCase();
  const maxDurationSec = options.maxDurationSec ?? DEFAULT_MAX_AUDIO_DURATION_SEC;

  if (
    normalized === 'audio/wav' ||
    normalized === 'audio/wave' ||
    normalized === 'audio/x-wav'
  ) {
    const decoded = decodeWavBuffer(buffer);
    return normalizeToTargetPcm(decoded, maxDurationSec);
  }

  if (normalized === 'audio/pcm' || normalized.startsWith('audio/l16')) {
    return normalizeRawPcm(buffer, AUDIO_PCM_SAMPLE_RATE, maxDurationSec);
  }

  throw new Error(
    `Unsupported audio MIME type for server-side PCM conversion: ${mimeType}. Upload WAV or convert before attach.`,
  );
}

function decodeWavBuffer(buffer: Buffer): WavPcmChunk {
  if (buffer.length < 44) {
    throw new Error('Invalid WAV file: buffer too small');
  }
  if (buffer.toString('ascii', 0, 4) !== 'RIFF' || buffer.toString('ascii', 8, 12) !== 'WAVE') {
    throw new Error('Invalid WAV file: missing RIFF/WAVE header');
  }

  let offset = 12;
  let audioFormat = 0;
  let channels = 0;
  let sampleRate = 0;
  let bitsPerSample = 0;
  let dataOffset = -1;
  let dataSize = 0;

  while (offset + 8 <= buffer.length) {
    const chunkId = buffer.toString('ascii', offset, offset + 4);
    const chunkSize = buffer.readUInt32LE(offset + 4);
    const chunkDataStart = offset + 8;

    if (chunkId === 'fmt ') {
      audioFormat = buffer.readUInt16LE(chunkDataStart);
      channels = buffer.readUInt16LE(chunkDataStart + 2);
      sampleRate = buffer.readUInt32LE(chunkDataStart + 4);
      bitsPerSample = buffer.readUInt16LE(chunkDataStart + 14);
    } else if (chunkId === 'data') {
      dataOffset = chunkDataStart;
      dataSize = chunkSize;
      break;
    }

    offset = chunkDataStart + chunkSize + (chunkSize % 2);
  }

  if (dataOffset < 0 || audioFormat !== 1 || bitsPerSample !== 16) {
    throw new Error('Unsupported WAV encoding: expected 16-bit PCM');
  }
  if (channels < 1 || channels > 2 || sampleRate <= 0) {
    throw new Error('Invalid WAV channel or sample rate metadata');
  }

  const pcm = buffer.subarray(dataOffset, dataOffset + dataSize);
  return { pcm: Buffer.from(pcm), sampleRate, channels, bitsPerSample };
}

function normalizeToTargetPcm(chunk: WavPcmChunk, maxDurationSec: number): AudioToPcmResult {
  let pcm = chunk.pcm;
  if (chunk.channels === 2) {
    pcm = stereoToMonoInt16(pcm);
  }
  if (chunk.sampleRate !== AUDIO_PCM_SAMPLE_RATE) {
    pcm = resampleInt16Mono(pcm, chunk.sampleRate, AUDIO_PCM_SAMPLE_RATE);
  }
  return capPcmDuration(pcm, AUDIO_PCM_SAMPLE_RATE, maxDurationSec);
}

function normalizeRawPcm(
  buffer: Buffer,
  sampleRate: number,
  maxDurationSec: number,
): AudioToPcmResult {
  if (buffer.length % 2 !== 0) {
    throw new Error('Raw PCM buffer length must be even (16-bit samples)');
  }
  let pcm = buffer;
  if (sampleRate !== AUDIO_PCM_SAMPLE_RATE) {
    pcm = resampleInt16Mono(pcm, sampleRate, AUDIO_PCM_SAMPLE_RATE);
  }
  return capPcmDuration(pcm, AUDIO_PCM_SAMPLE_RATE, maxDurationSec);
}

function stereoToMonoInt16(stereo: Buffer): Buffer {
  const sampleCount = stereo.length / 4;
  const mono = Buffer.alloc(sampleCount * 2);
  for (let i = 0; i < sampleCount; i += 1) {
    const left = stereo.readInt16LE(i * 4);
    const right = stereo.readInt16LE(i * 4 + 2);
    const mixed = Math.max(-32768, Math.min(32767, Math.round((left + right) / 2)));
    mono.writeInt16LE(mixed, i * 2);
  }
  return mono;
}

function resampleInt16Mono(input: Buffer, sourceRate: number, targetRate: number): Buffer {
  if (sourceRate === targetRate) {
    return input;
  }
  const inputSamples = input.length / 2;
  const outputSamples = Math.max(1, Math.round((inputSamples * targetRate) / sourceRate));
  const output = Buffer.alloc(outputSamples * 2);
  const ratio = sourceRate / targetRate;

  for (let i = 0; i < outputSamples; i += 1) {
    const sourceIndex = i * ratio;
    const index0 = Math.floor(sourceIndex);
    const index1 = Math.min(inputSamples - 1, index0 + 1);
    const frac = sourceIndex - index0;
    const sample0 = input.readInt16LE(index0 * 2);
    const sample1 = input.readInt16LE(index1 * 2);
    const interpolated = Math.round(sample0 + (sample1 - sample0) * frac);
    output.writeInt16LE(Math.max(-32768, Math.min(32767, interpolated)), i * 2);
  }
  return output;
}

function capPcmDuration(
  pcm: Buffer,
  sampleRate: number,
  maxDurationSec: number,
): AudioToPcmResult {
  const maxBytes = sampleRate * maxDurationSec * 2;
  const capped = pcm.length > maxBytes ? pcm.subarray(0, maxBytes) : pcm;
  const sampleCount = capped.length / 2;
  const durationMs = Math.round((sampleCount / sampleRate) * 1000);
  return {
    pcm: Buffer.from(capped),
    sampleRate: AUDIO_PCM_SAMPLE_RATE,
    durationMs,
    channels: 1,
  };
}

/** Test helper — build a minimal 16-bit mono WAV at the given sample rate. */
export function buildWavBufferFromPcm(
  pcm: Buffer,
  sampleRate: number,
  channels = 1,
): Buffer {
  const dataSize = pcm.length;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * channels * 2, 28);
  header.writeUInt16LE(channels * 2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(dataSize, 40);
  return Buffer.concat([header, pcm]);
}
