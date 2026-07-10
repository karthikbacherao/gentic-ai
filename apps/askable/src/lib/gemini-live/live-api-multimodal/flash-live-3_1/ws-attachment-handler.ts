/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module askable/gemini-live/live-api-multimodal/flash-live-3_1/ws-attachment-handler
 */

import { buildLiveVideoRealtimeInputMessage } from '@/lib/gemini-live/live-api-common';
import { audioFileToPcm } from '@/lib/media/audio-file-to-pcm';
import type { AttachmentKind } from '@/lib/media/attachment-validator';
import { videoFileToFrames } from '@/lib/media/video-file-to-frames';

export type CompletedAttachmentLike = {
  attachmentId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  buffer: Buffer;
};

export type AttachmentForwardPlan = {
  kind: AttachmentKind;
  realtimeMessages: Array<Record<string, unknown>>;
};

export function buildFlashLive31AttachmentForwardPlan(
  attachment: CompletedAttachmentLike,
): AttachmentForwardPlan {
  const mimeType = attachment.mimeType.trim().toLowerCase();
  const base64 = attachment.buffer.toString('base64');

  if (mimeType.startsWith('image/')) {
    return {
      kind: 'image',
      realtimeMessages: [
        {
          realtimeInput: {
            video: {
              data: base64,
              mimeType,
            },
          },
        },
      ],
    };
  }

  if (mimeType.startsWith('audio/')) {
    const pcm = audioFileToPcm(attachment.buffer, mimeType);
    return {
      kind: 'audio',
      realtimeMessages: [
        {
          realtimeInput: {
            audio: {
              data: pcm.pcm.toString('base64'),
              mimeType: 'audio/pcm;rate=16000',
            },
          },
        },
        {
          realtimeInput: {
            audioStreamEnd: true,
          },
        },
      ],
    };
  }

  const frames = videoFileToFrames(attachment.buffer, mimeType);
  return {
    kind: 'video',
    realtimeMessages: frames.map((frame) =>
      buildLiveVideoRealtimeInputMessage(frame.jpegBase64, 'image/jpeg'),
    ),
  };
}
