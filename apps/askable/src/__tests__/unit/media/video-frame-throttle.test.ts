/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * Unit tests — video frame throttle (P3-U01, P3-U02).
 */

import { describe, expect, it } from 'vitest';

import { VideoFrameThrottle } from '@/lib/media/video-frame-throttle';

describe('video-frame-throttle (Phase 3)', () => {
  it('P3-U01: forwards at most one frame per second for 30 incoming frames', () => {
    const throttle = new VideoFrameThrottle({ maxFps: 1 });
    let forwarded = 0;
    const start = 1_000_000;

    for (let i = 0; i < 30; i += 1) {
      const decision = throttle.shouldForward(start + i * 33);
      if (decision.action === 'forward') {
        forwarded += 1;
      }
    }

    expect(forwarded).toBeLessThanOrEqual(2);
    expect(forwarded).toBeGreaterThanOrEqual(1);
  });

  it('P3-U02: reset clears throttle state for the next stream', () => {
    const throttle = new VideoFrameThrottle({ maxFps: 1 });
    const t0 = 5_000;

    expect(throttle.shouldForward(t0).action).toBe('forward');
    expect(throttle.shouldForward(t0 + 100).action).toBe('drop');

    throttle.reset();

    expect(throttle.shouldForward(t0 + 200).action).toBe('forward');
  });
});
