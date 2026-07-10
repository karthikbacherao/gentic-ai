/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 */

import { describe, expect, it } from 'vitest';
import { buildSessionRequestBody } from '@/widget/askable-ws-multi-session';

describe('askable-ws-multi mode switch (P2-U08)', () => {
  it('requests live-api-multimodal qualifier for text mode', () => {
    const body = buildSessionRequestBody({
      siteId: 'agent-1',
      fingerprint: 'fp_abc',
      interactionMode: 'text',
      layout: 'panel',
    });

    expect(body.playground).toMatchObject({
      widgetType: 'askable-ws-multi',
      mode: 'live-api-text',
      layout: 'panel',
    });
  });

  it('omits live-api-text mode for voice sessions', () => {
    const body = buildSessionRequestBody({
      siteId: 'agent-1',
      fingerprint: 'fp_abc',
      interactionMode: 'voice',
    });

    expect(body.playground).toMatchObject({
      widgetType: 'askable-ws-multi',
      layout: 'panel',
    });
    expect((body.playground as Record<string, unknown>).mode).toBeUndefined();
  });
});
