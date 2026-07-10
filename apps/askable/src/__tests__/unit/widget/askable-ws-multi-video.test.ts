/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * Unit tests — live video mutual exclusion (P3-U05).
 */

import { describe, expect, it } from 'vitest';

import { resolveLiveVideoSourceTransition } from '@/widget/askable-ws-multi-video-capture';

describe('askable-ws-multi live video (Phase 3)', () => {
  it('P3-U05: starting screen while camera is active requires stopping camera first', () => {
    const transition = resolveLiveVideoSourceTransition('camera', 'screen');
    expect(transition.shouldStopCurrent).toBe(true);
    expect(transition.nextSource).toBe('screen');
  });

  it('P3-U05: starting camera when idle does not stop an existing stream', () => {
    const transition = resolveLiveVideoSourceTransition(null, 'camera');
    expect(transition.shouldStopCurrent).toBe(false);
    expect(transition.nextSource).toBe('camera');
  });
});
