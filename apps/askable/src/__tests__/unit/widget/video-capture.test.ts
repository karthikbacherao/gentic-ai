/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * Unit tests — JPEG frame size guard (P3-U06).
 */

import { describe, expect, it } from 'vitest';

import {
  LIVE_VIDEO_JPEG_MAX_BYTES,
  estimateBase64Bytes,
} from '@/widget/askable-ws-multi-video-capture';
import { buildSyntheticJpegFrame } from '@/lib/media/video-file-to-frames';

describe('video-capture encoding (Phase 3)', () => {
  it('P3-U06: synthetic JPEG frame stays under configured max bytes', () => {
    const base64 = buildSyntheticJpegFrame(Buffer.from('video-capture-test'), 0, 3);
    expect(estimateBase64Bytes(base64)).toBeLessThan(LIVE_VIDEO_JPEG_MAX_BYTES);
  });
});
