/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * Unit tests — live video websocket handler (P3-U03, P3-U04).
 */

import { describe, expect, it } from 'vitest';

import { VideoStreamSessionHandler } from '@/lib/websocket/protocols/video-stream-handler';
import { buildSyntheticJpegFrame } from '@/lib/media/video-file-to-frames';

describe('video-stream-handler (Phase 3)', () => {
  it('P3-U03: rejects video_frame before stream start', () => {
    const handler = new VideoStreamSessionHandler({ maxFps: 1 });
    const result = handler.handleFrame({
      type: 'video_frame',
      source: 'camera',
      mimeType: 'image/jpeg',
      data: buildSyntheticJpegFrame(Buffer.from('frame'), 0, 1),
      sequence: 1,
      timestampMs: Date.now(),
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toMatch(/before video_stream_start/i);
    }
  });

  it('P3-U03: accepts start → frame → end sequence', () => {
    const handler = new VideoStreamSessionHandler({ maxFps: 1 });
    const start = handler.handleStart({ type: 'video_stream_start', source: 'camera' });
    expect(start.ok).toBe(true);

    const frame = handler.handleFrame(
      {
        type: 'video_frame',
        source: 'camera',
        mimeType: 'image/jpeg',
        data: buildSyntheticJpegFrame(Buffer.from('frame'), 0, 1),
        sequence: 1,
        timestampMs: 1000,
      },
      1000,
    );
    expect(frame.ok).toBe(true);
    if (frame.ok) {
      expect(frame.geminiMessages?.length).toBe(1);
    }

    const end = handler.handleEnd({ type: 'video_stream_end', source: 'camera' });
    expect(end.ok).toBe(true);
    expect(handler.getActiveSource()).toBeNull();
  });

  it('P3-U04: preserves camera vs screen source routing', () => {
    const handler = new VideoStreamSessionHandler({ maxFps: 1 });
    handler.handleStart({ type: 'video_stream_start', source: 'screen' });

    const mismatch = handler.handleFrame(
      {
        type: 'video_frame',
        source: 'camera',
        mimeType: 'image/jpeg',
        data: buildSyntheticJpegFrame(Buffer.from('frame'), 0, 1),
        sequence: 1,
        timestampMs: 2000,
      },
      2000,
    );
    expect(mismatch.ok).toBe(false);

    const match = handler.handleFrame(
      {
        type: 'video_frame',
        source: 'screen',
        mimeType: 'image/jpeg',
        data: buildSyntheticJpegFrame(Buffer.from('screen'), 0, 1),
        sequence: 1,
        timestampMs: 2000,
      },
      2000,
    );
    expect(match.ok).toBe(true);
  });

  it('P3-U03: throttles burst frames and emits throttle notice', () => {
    const handler = new VideoStreamSessionHandler({ maxFps: 1 });
    handler.handleStart({ type: 'video_stream_start', source: 'camera' });

    const first = handler.handleFrame(
      {
        type: 'video_frame',
        source: 'camera',
        mimeType: 'image/jpeg',
        data: buildSyntheticJpegFrame(Buffer.from('a'), 0, 1),
        sequence: 1,
        timestampMs: 3000,
      },
      3000,
    );
    const second = handler.handleFrame(
      {
        type: 'video_frame',
        source: 'camera',
        mimeType: 'image/jpeg',
        data: buildSyntheticJpegFrame(Buffer.from('b'), 1, 1),
        sequence: 2,
        timestampMs: 3100,
      },
      3100,
    );

    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    if (second.ok) {
      expect(second.geminiMessages ?? []).toHaveLength(0);
      expect(second.outbound?.[0]).toMatchObject({
        type: 'video_stream_throttle',
        maxFps: 1,
        source: 'camera',
      });
    }
  });
});
