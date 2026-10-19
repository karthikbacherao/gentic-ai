/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * Unit tests for centralized native-audio model config (TC-U-01).
 */

import { afterEach, describe, expect, it, vi } from 'vitest';

describe('ASKABLE native audio model config (TC-U-01)', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.resetModules();
  });

  it('defaults to gemini-3.1-flash-live-preview (Sprint 6 production default)', async () => {
    delete process.env.ASKABLE_LIVE_API_VOICE_MODEL_ID;
    delete process.env.ASKABLE_NATIVE_AUDIO_MODEL_ID;
    delete process.env.NEXT_PUBLIC_ASKABLE_LIVE_API_VOICE_MODEL_ID;
    delete process.env.NEXT_PUBLIC_ASKABLE_NATIVE_AUDIO_MODEL_ID;
    vi.resetModules();

    const ai = await import('@/lib/config/ai');

    expect(ai.ASKABLE_NATIVE_AUDIO_MODEL_ID).toBe('gemini-3.1-flash-live-preview');
    expect(ai.ASKABLE_LIVE_API_VOICE_MODEL_ID).toBe('gemini-3.1-flash-live-preview');
    expect(ai.DEFAULT_ASKABLE_NATIVE_AUDIO_MODEL_ID).toBe('gemini-3.1-flash-live-preview');
    expect(ai.ROLLBACK_ASKABLE_LIVE_API_VOICE_MODEL_ID).toBe(
      'gemini-2.5-flash-native-audio-preview-12-2025',
    );
  });

  it('respects ASKABLE_NATIVE_AUDIO_MODEL_ID env override', async () => {
    process.env.ASKABLE_NATIVE_AUDIO_MODEL_ID = 'gemini-override-from-env';
    vi.resetModules();

    const ai = await import('@/lib/config/ai');

    expect(ai.ASKABLE_NATIVE_AUDIO_MODEL_ID).toBe('gemini-override-from-env');
  });

  it('prefers server env over NEXT_PUBLIC when both are set', async () => {
    process.env.ASKABLE_NATIVE_AUDIO_MODEL_ID = 'server-model';
    process.env.NEXT_PUBLIC_ASKABLE_NATIVE_AUDIO_MODEL_ID = 'client-model';
    vi.resetModules();

    const ai = await import('@/lib/config/ai');

    expect(ai.ASKABLE_NATIVE_AUDIO_MODEL_ID).toBe('server-model');
  });

  it('getNativeAudioLiveModelResource adds models/ prefix', async () => {
    vi.resetModules();
    const ai = await import('@/lib/config/ai');

    expect(ai.getNativeAudioLiveModelResource('gemini-test-model')).toBe(
      'models/gemini-test-model',
    );
    expect(ai.getNativeAudioLiveModelResource('models/gemini-test-model')).toBe(
      'models/gemini-test-model',
    );
  });

  it('TARGET_ASKABLE_NATIVE_AUDIO_MODEL_ID is gemini-3.8-live (migration target)', async () => {
    vi.resetModules();
    const ai = await import('@/lib/config/ai');
    expect(ai.TARGET_ASKABLE_NATIVE_AUDIO_MODEL_ID).toBe('gemini-3.8-live');
    expect(ai.TARGET_ASKABLE_LIVE_API_VOICE_MODEL_ID).toBe('gemini-3.8-live');
  });

  it('isNativeAudioStaging31Model detects production 3.1 default', async () => {
    vi.resetModules();
    const ai = await import('@/lib/config/ai');
    expect(ai.isNativeAudioStaging31Model('gemini-3.1-flash-live-preview')).toBe(true);
    expect(ai.isNativeAudioStaging31Model('models/gemini-3.1-flash-live-preview')).toBe(true);
    expect(ai.isNativeAudioStaging31Model('gemini-2.5-flash-native-audio-preview-12-2025')).toBe(false);
    expect(ai.isNativeAudioStaging31Model('gemini-3.8-live')).toBe(false);
  });

  it('isNativeAudioStaging38Model detects 3.8 migration target', async () => {
    vi.resetModules();
    const ai = await import('@/lib/config/ai');
    expect(ai.isNativeAudioStaging38Model('gemini-3.8-live')).toBe(true);
    expect(ai.isNativeAudioStaging38Model('models/gemini-3.8-live')).toBe(true);
    expect(ai.isNativeAudioStaging38Model('gemini-3.1-flash-live-preview')).toBe(false);
  });
});
