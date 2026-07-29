/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 */

import { describe, expect, it } from 'vitest';
import {
  decodeProtofaceMediaRecord,
  encodeProtofaceMediaRecord,
  ProtofaceMediaMessageType,
  resamplePcm16Mono,
} from '@/lib/protoface/media-protocol';

describe('Protoface media protocol', () => {
  it('round-trips binary media records', () => {
    const encoded = encodeProtofaceMediaRecord(
      ProtofaceMediaMessageType.Audio,
      { sample_rate: 16_000, num_channels: 1 },
      new Uint8Array([1, 2, 3, 4]),
    );

    const decoded = decodeProtofaceMediaRecord(encoded);

    expect(decoded.type).toBe(ProtofaceMediaMessageType.Audio);
    expect(decoded.header).toEqual({ sample_rate: 16_000, num_channels: 1 });
    expect([...decoded.blob]).toEqual([1, 2, 3, 4]);
  });

  it('rejects records with a mismatched length prefix', () => {
    const encoded = new Uint8Array(
      encodeProtofaceMediaRecord(ProtofaceMediaMessageType.Flush),
    );
    new DataView(encoded.buffer).setUint32(0, 999, false);

    expect(() => decodeProtofaceMediaRecord(encoded)).toThrow('length mismatch');
  });

  it('resamples little-endian PCM16 from 24 kHz to 16 kHz', () => {
    const samples = [0, 1000, 2000, 3000, 4000, 5000];
    const input = new Uint8Array(samples.length * 2);
    const view = new DataView(input.buffer);
    samples.forEach((sample, index) => view.setInt16(index * 2, sample, true));

    const output = resamplePcm16Mono(input, 24_000, 16_000);
    const outputView = new DataView(output.buffer);
    const result = Array.from(
      { length: output.byteLength / 2 },
      (_, index) => outputView.getInt16(index * 2, true),
    );

    expect(result).toEqual([0, 1500, 3000, 4500]);
  });
});
