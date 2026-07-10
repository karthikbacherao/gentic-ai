/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * Unit tests — qualifier router (Phase 1).
 */

import { describe, expect, it } from 'vitest';

import {
  isMultimodalSession,
  resolveSessionQualifier,
  shouldHandleClientText,
  shouldSuppressAgentAudio,
} from '@/lib/websocket/protocols/qualifier-router';

describe('qualifier-router (P1-U05)', () => {
  it('routes live-api-voice by default', () => {
    expect(resolveSessionQualifier({})).toBe('live-api-voice');
    expect(shouldHandleClientText({})).toBe(false);
    expect(shouldSuppressAgentAudio({})).toBe(false);
  });

  it('routes live-api-multimodal sessions', () => {
    const session = { qualifier: 'live-api-multimodal' as const };
    expect(resolveSessionQualifier(session)).toBe('live-api-multimodal');
    expect(isMultimodalSession(session)).toBe(true);
    expect(shouldHandleClientText(session)).toBe(true);
    expect(shouldSuppressAgentAudio(session)).toBe(true);
  });

  it('allows audio when textModeSuppressAudio is false', () => {
    expect(
      shouldSuppressAgentAudio({
        qualifier: 'live-api-multimodal',
        textModeSuppressAudio: false,
      }),
    ).toBe(false);
  });
});
