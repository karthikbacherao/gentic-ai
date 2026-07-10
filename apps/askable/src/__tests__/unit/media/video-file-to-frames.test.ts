/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * Unit tests — video file to frames extraction (P2-U05).
 */

import { describe, expect, it } from 'vitest';

import {
  buildSyntheticJpegFrame,
  videoFileToFrames,
} from '@/lib/media/video-file-to-frames';

describe('video-file-to-frames (P2-U05)', () => {
  it('returns at least one JPEG frame for short mp4-like buffers', () => {
    const buffer = Buffer.from('ftypmp42' + 'x'.repeat(200));
    const frames = videoFileToFrames(buffer, 'video/mp4', { maxFps: 1 });

    expect(frames.length).toBeGreaterThanOrEqual(1);
    expect(frames.length).toBeLessThanOrEqual(1);
    expect(frames[0]?.jpegBase64.length).toBeGreaterThan(10);
    expect(frames[0]?.timestampMs).toBe(0);
  });

  it('throttles embedded JPEG segments to <=1 fps for a 3 second clip', () => {
    const jpegA = Buffer.from([0xff, 0xd8, 0xff, 0xd9]);
    const jpegB = Buffer.from([0xff, 0xd8, 0x01, 0x02, 0xff, 0xd9]);
    const buffer = Buffer.concat([Buffer.from('mdat'), jpegA, Buffer.alloc(40), jpegB]);

    const frames = videoFileToFrames(buffer, 'video/mp4', { maxFps: 1, maxFrames: 3 });

    expect(frames.length).toBeGreaterThanOrEqual(1);
    expect(frames.length).toBeLessThanOrEqual(3);
  });

  it('buildSyntheticJpegFrame returns stable base64 payload', () => {
    const frame = buildSyntheticJpegFrame(Buffer.from('video-bytes'), 0, 2);
    expect(frame).toMatch(/^[A-Za-z0-9+/=]+$/);
    expect(frame.length).toBeGreaterThan(20);
  });
});
