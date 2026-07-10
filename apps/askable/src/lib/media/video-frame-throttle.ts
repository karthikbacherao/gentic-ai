/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module askable/media/video-frame-throttle
 *
 * Server-side frame throttle for Live API video input (≤1 fps toward Gemini).
 */

export type VideoFrameThrottleOptions = {
  maxFps?: number;
};

export type VideoFrameThrottleDecision =
  | { action: 'forward'; forwardedCount: number }
  | { action: 'drop'; reason: 'rate_limit' };

export class VideoFrameThrottle {
  private lastForwardedAtMs: number | null = null;
  private forwardedCount = 0;
  private readonly minIntervalMs: number;
  private readonly maxFps: number;

  constructor(options: VideoFrameThrottleOptions = {}) {
    this.maxFps = options.maxFps ?? 1;
    this.minIntervalMs = 1000 / this.maxFps;
  }

  getMaxFps(): number {
    return this.maxFps;
  }

  shouldForward(nowMs: number): VideoFrameThrottleDecision {
    if (
      this.lastForwardedAtMs === null ||
      nowMs - this.lastForwardedAtMs >= this.minIntervalMs
    ) {
      this.lastForwardedAtMs = nowMs;
      this.forwardedCount += 1;
      return { action: 'forward', forwardedCount: this.forwardedCount };
    }
    return { action: 'drop', reason: 'rate_limit' };
  }

  reset(): void {
    this.lastForwardedAtMs = null;
    this.forwardedCount = 0;
  }
}
