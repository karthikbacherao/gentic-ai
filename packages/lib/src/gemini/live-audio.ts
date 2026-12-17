/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module gemini/live-audio
 *
 * Browser-safe audio helpers for Gemini Live hooks.
 *
 * Live API audio facts: output is 16-bit PCM at 24 kHz (mono); microphone
 * input is sent as 16-bit PCM at 16 kHz. These helpers avoid Node-only APIs
 * (`Buffer`) so they work in client bundles.
 */

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** Gemini Live audio output is always 24 kHz mono PCM16. */
export const LIVE_OUTPUT_SAMPLE_RATE = 24_000;

/** MIME type for microphone PCM sent through `sendRealtimeInput`. */
export const LIVE_INPUT_PCM_MIME_TYPE = `audio/pcm;rate=16000`;

/** Keeps `String.fromCharCode` argument counts below engine limits. */
const BASE64_CHUNK_SIZE = 0x8000;

/** Signed 16-bit PCM full scale; divides samples into [-1, 1). */
const PCM16_FULL_SCALE = 32768;

const AUDIO_CHANNEL_COUNT = 1;
const AUDIO_ENDED_EVENT = `ended`;

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface PlayedPcmChunk {
  source: AudioBufferSourceNode;
  /** When the next chunk should start so playback stays gapless. */
  nextStartTime: number;
  sampleCount: number;
}

export interface PlayPcmChunkParams {
  context: AudioContext;
  outputNode: AudioNode;
  base64: string;
  /** Earliest start time; clamped to `context.currentTime`. */
  startTime: number;
  onEnded?: (source: AudioBufferSourceNode) => void;
}

// ---------------------------------------------------------------------------
// Base64 helpers
// ---------------------------------------------------------------------------

/**
 * Decodes a base64 string into raw bytes (browser and Node >= 16).
 *
 * @param base64 - Standard base64 text (no data-URL prefix).
 * @returns The decoded bytes.
 * @throws When `base64` is not valid base64 (from `atob`).
 */
export function base64ToBytes(base64: string): Uint8Array {

  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Encodes bytes as base64 without spreading the whole array into
 * `String.fromCharCode` (stack-safe for large buffers).
 *
 * @param bytes - Raw bytes to encode.
 * @returns Standard base64 text.
 */
export function bytesToBase64(bytes: Uint8Array): string {

  let binary = ``;
  for (let offset = 0; offset < bytes.length; offset += BASE64_CHUNK_SIZE) {
    const chunk = bytes.subarray(offset, offset + BASE64_CHUNK_SIZE);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

/**
 * Converts a Blob (for example a recorded audio chunk) to base64.
 *
 * @param blob - Blob whose bytes are encoded.
 * @returns Standard base64 text of the blob contents.
 */
export async function blobToBase64(blob: Blob): Promise<string> {
  return bytesToBase64(new Uint8Array(await blob.arrayBuffer()));
}

// ---------------------------------------------------------------------------
// PCM16 decoding and playback
// ---------------------------------------------------------------------------

/**
 * Decodes base64 PCM16 (little-endian) into float samples in [-1, 1].
 *
 * @param base64 - Base64 text of little-endian signed 16-bit samples.
 * @returns One float per complete sample; a trailing odd byte is dropped.
 * @throws When `base64` is not valid base64.
 */
export function base64Pcm16ToFloat32(base64: string): Float32Array {

  const bytes = base64ToBytes(base64);
  const bytesPerSample = Int16Array.BYTES_PER_ELEMENT;
  const sampleCount = Math.floor(bytes.byteLength / bytesPerSample);
  const view = new DataView(
    bytes.buffer,
    bytes.byteOffset,
    sampleCount * bytesPerSample,
  );
  const samples = new Float32Array(sampleCount);
  for (let i = 0; i < sampleCount; i += 1) {
    samples[i] = view.getInt16(i * bytesPerSample, true) / PCM16_FULL_SCALE;
  }
  return samples;
}

/**
 * Schedules a base64 PCM16 chunk for playback on `outputNode`.
 *
 * @param params - Context, destination node, chunk data, start time and an
 *   optional `onEnded` callback (see `PlayPcmChunkParams`).
 * @returns The source (so callers can stop it on interruption), the next
 *   gapless start time and the decoded sample count.
 *
 * Side effects: creates and starts an `AudioBufferSourceNode`.
 *
 * Invariants:
 *
 * - `params.context` is running (not closed); the chunk starts at
 *   `max(params.startTime, context.currentTime)`.
 * - Audio is mono at `LIVE_OUTPUT_SAMPLE_RATE`.
 */
export function playBase64Pcm16Chunk(
  params: PlayPcmChunkParams,
): PlayedPcmChunk {

  const { context, outputNode, base64, onEnded } = params;
  const samples = base64Pcm16ToFloat32(base64);

  const audioBuffer = context.createBuffer(
    AUDIO_CHANNEL_COUNT,
    samples.length,
    LIVE_OUTPUT_SAMPLE_RATE,
  );
  audioBuffer.getChannelData(0).set(samples);

  const source = context.createBufferSource();
  source.buffer = audioBuffer;
  source.connect(outputNode);
  if (onEnded) {
    source.addEventListener(AUDIO_ENDED_EVENT, () => onEnded(source));
  }

  const startTime = Math.max(params.startTime, context.currentTime);
  source.start(startTime);

  return {
    source,
    nextStartTime: startTime + audioBuffer.duration,
    sampleCount: samples.length,
  };
}
