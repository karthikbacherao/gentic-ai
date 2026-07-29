/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module askable/protoface/media-protocol
 *
 * Binary media framing for the Protoface Pipecat WebSocket relay.
 */

export enum ProtofaceMediaMessageType {
  Audio = 0x01,
  Flush = 0x02,
  Interrupt = 0x03,
  ListenAudio = 0x04,
  Close = 0x05,
  Ready = 0x10,
  Video = 0x11,
  Metrics = 0x12,
  Error = 0x13,
}

export type ProtofaceMediaRecord = {
  type: ProtofaceMediaMessageType;
  header: Record<string, unknown>;
  blob: Uint8Array;
};

const MAX_RECORD_BYTES = 64 * 1024 * 1024;
const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

export function encodeProtofaceMediaRecord(
  type: ProtofaceMediaMessageType,
  header: Record<string, unknown> = {},
  blob: Uint8Array = new Uint8Array(),
): ArrayBuffer {
  const headerBytes = textEncoder.encode(JSON.stringify(header));
  const bodyLength = 1 + 4 + headerBytes.byteLength + blob.byteLength;
  if (bodyLength > MAX_RECORD_BYTES) {
    throw new Error(`Protoface media record exceeds ${MAX_RECORD_BYTES} bytes`);
  }

  const output = new Uint8Array(4 + bodyLength);
  const view = new DataView(output.buffer);
  view.setUint32(0, bodyLength, false);
  output[4] = type;
  view.setUint32(5, headerBytes.byteLength, false);
  output.set(headerBytes, 9);
  output.set(blob, 9 + headerBytes.byteLength);
  return output.buffer;
}

export function decodeProtofaceMediaRecord(data: ArrayBuffer | Uint8Array): ProtofaceMediaRecord {
  const bytes =
    data instanceof Uint8Array
      ? new Uint8Array(data.buffer, data.byteOffset, data.byteLength)
      : new Uint8Array(data);

  if (bytes.byteLength < 9) {
    throw new Error('Protoface media record is too short');
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const bodyLength = view.getUint32(0, false);
  if (bodyLength > MAX_RECORD_BYTES) {
    throw new Error('Protoface media record is too large');
  }
  if (bytes.byteLength !== bodyLength + 4) {
    throw new Error(
      `Protoface media record length mismatch: expected ${bodyLength + 4}, got ${bytes.byteLength}`,
    );
  }

  const headerLength = view.getUint32(5, false);
  const headerEnd = 9 + headerLength;
  if (headerEnd > bytes.byteLength) {
    throw new Error('Protoface media record header is truncated');
  }

  const parsedHeader = headerLength
    ? JSON.parse(textDecoder.decode(bytes.subarray(9, headerEnd)))
    : {};
  if (!parsedHeader || typeof parsedHeader !== 'object' || Array.isArray(parsedHeader)) {
    throw new Error('Protoface media record header must be an object');
  }

  return {
    type: bytes[4] as ProtofaceMediaMessageType,
    header: parsedHeader as Record<string, unknown>,
    blob: bytes.slice(headerEnd),
  };
}

export function decodeBase64Bytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

/** Linear PCM16 mono resampling. Askable emits 24 kHz; Protoface accepts 16 kHz. */
export function resamplePcm16Mono(
  inputBytes: Uint8Array,
  sourceSampleRate: number,
  targetSampleRate: number,
): Uint8Array {
  if (inputBytes.byteLength % 2 !== 0) {
    throw new Error('PCM16 audio must contain an even number of bytes');
  }
  if (sourceSampleRate <= 0 || targetSampleRate <= 0) {
    throw new Error('Audio sample rates must be positive');
  }
  if (sourceSampleRate === targetSampleRate) {
    return inputBytes.slice();
  }

  const inputLength = inputBytes.byteLength / 2;
  if (inputLength === 0) {
    return new Uint8Array();
  }

  const input = new DataView(inputBytes.buffer, inputBytes.byteOffset, inputBytes.byteLength);
  const outputLength = Math.max(1, Math.floor((inputLength * targetSampleRate) / sourceSampleRate));
  const outputBytes = new Uint8Array(outputLength * 2);
  const output = new DataView(outputBytes.buffer);
  const ratio = sourceSampleRate / targetSampleRate;

  for (let index = 0; index < outputLength; index += 1) {
    const position = index * ratio;
    const leftIndex = Math.min(Math.floor(position), inputLength - 1);
    const rightIndex = Math.min(leftIndex + 1, inputLength - 1);
    const fraction = position - leftIndex;
    const left = input.getInt16(leftIndex * 2, true);
    const right = input.getInt16(rightIndex * 2, true);
    const sample = Math.round(left + (right - left) * fraction);
    output.setInt16(index * 2, Math.max(-32768, Math.min(32767, sample)), true);
  }

  return outputBytes;
}
