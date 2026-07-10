/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module askable/websocket/protocols/video-stream-handler
 */

import { buildLiveVideoRealtimeInputMessage } from '@/lib/gemini-live/live-api-common';
import { VideoFrameThrottle } from '@/lib/media/video-frame-throttle';

export type VideoStreamSource = 'camera' | 'screen';

export type VideoStreamStartMessage = {
  type: 'video_stream_start';
  source: VideoStreamSource;
  turnId?: string;
};

export type VideoFrameMessage = {
  type: 'video_frame';
  source: VideoStreamSource;
  mimeType: string;
  data: string;
  sequence: number;
  timestampMs: number;
};

export type VideoStreamEndMessage = {
  type: 'video_stream_end';
  source: VideoStreamSource;
};

export type VideoStreamOutboundMessage =
  | { type: 'video_stream_ack'; source: VideoStreamSource }
  | { type: 'video_stream_throttle'; maxFps: number; source: VideoStreamSource };

export type VideoStreamHandleResult =
  | {
      ok: true;
      outbound?: VideoStreamOutboundMessage[];
      geminiMessages?: Array<Record<string, unknown>>;
    }
  | { ok: false; reason: string };

const ALLOWED_FRAME_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);

export class VideoStreamSessionHandler {
  private activeSource: VideoStreamSource | null = null;
  private readonly throttle: VideoFrameThrottle;

  constructor(options: { maxFps?: number } = {}) {
    this.throttle = new VideoFrameThrottle(options);
  }

  getActiveSource(): VideoStreamSource | null {
    return this.activeSource;
  }

  handleStart(message: VideoStreamStartMessage): VideoStreamHandleResult {
    const source = normalizeSource(message.source);
    if (!source) {
      return { ok: false, reason: 'Invalid video stream source' };
    }
    if (this.activeSource && this.activeSource !== source) {
      return {
        ok: false,
        reason: `Another ${this.activeSource} stream is already active`,
      };
    }
    this.activeSource = source;
    this.throttle.reset();
    return {
      ok: true,
      outbound: [{ type: 'video_stream_ack', source }],
    };
  }

  handleFrame(message: VideoFrameMessage, nowMs = Date.now()): VideoStreamHandleResult {
    const source = normalizeSource(message.source);
    if (!source) {
      return { ok: false, reason: 'Invalid video stream source' };
    }
    if (!this.activeSource) {
      return { ok: false, reason: 'video_frame received before video_stream_start' };
    }
    if (this.activeSource !== source) {
      return { ok: false, reason: `video_frame source mismatch (active: ${this.activeSource})` };
    }
    const mimeType = typeof message.mimeType === 'string' ? message.mimeType.trim().toLowerCase() : '';
    if (!ALLOWED_FRAME_MIME.has(mimeType)) {
      return { ok: false, reason: `Unsupported video frame MIME type: ${message.mimeType}` };
    }
    if (typeof message.data !== 'string' || !message.data.trim()) {
      return { ok: false, reason: 'video_frame data must be a non-empty base64 string' };
    }

    const decision = this.throttle.shouldForward(nowMs);
    if (decision.action === 'drop') {
      return {
        ok: true,
        outbound: [
          {
            type: 'video_stream_throttle',
            maxFps: this.throttle.getMaxFps(),
            source,
          },
        ],
      };
    }

    return {
      ok: true,
      geminiMessages: [buildLiveVideoRealtimeInputMessage(message.data, mimeType)],
    };
  }

  handleEnd(message: VideoStreamEndMessage): VideoStreamHandleResult {
    const source = normalizeSource(message.source);
    if (!source) {
      return { ok: false, reason: 'Invalid video stream source' };
    }
    if (!this.activeSource) {
      return { ok: false, reason: 'video_stream_end received with no active stream' };
    }
    if (this.activeSource !== source) {
      return { ok: false, reason: `video_stream_end source mismatch (active: ${this.activeSource})` };
    }
    this.activeSource = null;
    this.throttle.reset();
    return { ok: true };
  }

  reset(): void {
    this.activeSource = null;
    this.throttle.reset();
  }
}

export function parseVideoStreamStartMessage(raw: unknown): VideoStreamStartMessage | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const record = raw as Record<string, unknown>;
  const source = normalizeSource(record.source);
  if (record.type !== 'video_stream_start' || !source) {
    return null;
  }
  return {
    type: 'video_stream_start',
    source,
    turnId: typeof record.turnId === 'string' ? record.turnId : undefined,
  };
}

export function parseVideoFrameMessage(raw: unknown): VideoFrameMessage | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const record = raw as Record<string, unknown>;
  const source = normalizeSource(record.source);
  if (record.type !== 'video_frame' || !source) {
    return null;
  }
  const mimeType = typeof record.mimeType === 'string' ? record.mimeType : '';
  const data = typeof record.data === 'string' ? record.data : '';
  const sequence = typeof record.sequence === 'number' ? record.sequence : NaN;
  const timestampMs = typeof record.timestampMs === 'number' ? record.timestampMs : NaN;
  if (!mimeType || !data || !Number.isFinite(sequence) || !Number.isFinite(timestampMs)) {
    return null;
  }
  return { type: 'video_frame', source, mimeType, data, sequence, timestampMs };
}

export function parseVideoStreamEndMessage(raw: unknown): VideoStreamEndMessage | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const record = raw as Record<string, unknown>;
  const source = normalizeSource(record.source);
  if (record.type !== 'video_stream_end' || !source) {
    return null;
  }
  return { type: 'video_stream_end', source };
}

function normalizeSource(value: unknown): VideoStreamSource | null {
  return value === 'camera' || value === 'screen' ? value : null;
}
