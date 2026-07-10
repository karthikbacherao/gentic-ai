/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * Unit tests — multimodal model config (Phase 0).
 */

import { afterEach, describe, expect, it, vi } from 'vitest';

describe('ai multimodal config (P0-U05)', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.resetModules();
  });

  it('reads ASKABLE_LIVE_API_MULTIMODAL_MODEL_ID from env', async () => {
    process.env.ASKABLE_LIVE_API_MULTIMODAL_MODEL_ID = 'custom-multimodal-model';
    const { ASKABLE_LIVE_API_MULTIMODAL_MODEL_ID } = await import('@/lib/config/ai');
    expect(ASKABLE_LIVE_API_MULTIMODAL_MODEL_ID).toBe('custom-multimodal-model');
  });

  it('falls back to gemini-3.1-flash-live-preview', async () => {
    delete process.env.ASKABLE_LIVE_API_MULTIMODAL_MODEL_ID;
    delete process.env.NEXT_PUBLIC_ASKABLE_LIVE_API_MULTIMODAL_MODEL_ID;
    const { ASKABLE_LIVE_API_MULTIMODAL_MODEL_ID, DEFAULT_ASKABLE_LIVE_API_MULTIMODAL_MODEL_ID } =
      await import('@/lib/config/ai');
    expect(ASKABLE_LIVE_API_MULTIMODAL_MODEL_ID).toBe(DEFAULT_ASKABLE_LIVE_API_MULTIMODAL_MODEL_ID);
    expect(DEFAULT_ASKABLE_LIVE_API_MULTIMODAL_MODEL_ID).toBe('gemini-3.1-flash-live-preview');
  });
});
