/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * Unit tests — multimodal attachment forwarding plan (P2-T16).
 */

import { describe, expect, it } from 'vitest';

import { buildFlashLive31AttachmentForwardPlan } from '@/lib/gemini-live/live-api-multimodal';
import { buildWavBufferFromPcm } from '@/lib/media/audio-file-to-pcm';

describe('live-api-multimodal attachment forward plan', () => {
  it('builds image attachment as single video realtime message', () => {
    const plan = buildFlashLive31AttachmentForwardPlan({
      attachmentId: 'att_img',
      fileName: 'sample.png',
      mimeType: 'image/png',
      sizeBytes: 3,
      buffer: Buffer.from([1, 2, 3]),
    });

    expect(plan.kind).toBe('image');
    expect(plan.realtimeMessages).toHaveLength(1);
    expect(plan.realtimeMessages[0]).toMatchObject({
      realtimeInput: { video: { mimeType: 'image/png' } },
    });
  });

  it('builds audio attachment with PCM stream-end marker', () => {
    const pcm = Buffer.alloc(3200);
    const wav = buildWavBufferFromPcm(pcm, 16000, 1);
    const plan = buildFlashLive31AttachmentForwardPlan({
      attachmentId: 'att_audio',
      fileName: 'sample.wav',
      mimeType: 'audio/wav',
      sizeBytes: wav.length,
      buffer: wav,
    });

    expect(plan.kind).toBe('audio');
    expect(plan.realtimeMessages).toHaveLength(2);
    expect(plan.realtimeMessages[0]).toMatchObject({
      realtimeInput: { audio: { mimeType: 'audio/pcm;rate=16000' } },
    });
    expect(plan.realtimeMessages[1]).toMatchObject({
      realtimeInput: { audioStreamEnd: true },
    });
  });

  it('builds video attachment as JPEG frame messages', () => {
    const plan = buildFlashLive31AttachmentForwardPlan({
      attachmentId: 'att_video',
      fileName: 'sample.mp4',
      mimeType: 'video/mp4',
      sizeBytes: 12,
      buffer: Buffer.from('ftypmp42vid'),
    });

    expect(plan.kind).toBe('video');
    expect(plan.realtimeMessages.length).toBeGreaterThanOrEqual(1);
    expect(plan.realtimeMessages[0]).toMatchObject({
      realtimeInput: { video: { mimeType: 'image/jpeg' } },
    });
  });
});
