/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * Helpers for Sprint 4 Gemini 3.1 staging validation (TC-E-*).
 */

export const STAGING_31_MODEL_ID = 'gemini-3.1-flash-live-preview';
export const STAGING_25_MODEL_ID = 'gemini-2.5-flash-native-audio-preview-12-2025';

export function readConfiguredNativeAudioModelId(): string {
  return (
    process.env.ASKABLE_NATIVE_AUDIO_MODEL_ID?.trim() ||
    process.env.NEXT_PUBLIC_ASKABLE_NATIVE_AUDIO_MODEL_ID?.trim() ||
    'gemini-2.5-flash-native-audio-preview-12-2025'
  );
}

export function isStaging31Configured(): boolean {
  return readConfiguredNativeAudioModelId() === STAGING_31_MODEL_ID;
}

export function logNativeAudioModelConfig(): void {
  const model = readConfiguredNativeAudioModelId();
  console.log('[staging-31] Native audio model:', model);
  if (!isStaging31Configured()) {
    console.warn(
      `[staging-31] Expected ${STAGING_31_MODEL_ID}. Set ASKABLE_NATIVE_AUDIO_MODEL_ID and NEXT_PUBLIC_ASKABLE_NATIVE_AUDIO_MODEL_ID.`,
    );
  }
}

export function requireStaging31OrSkip(test: { skip: (condition: boolean, description: string) => void }): void {
  test.skip(!isStaging31Configured(), `Requires ${STAGING_31_MODEL_ID} via env override`);
}

export function requireGeminiApiKeyOrSkip(test: { skip: (condition: boolean, description: string) => void }): void {
  test.skip(!process.env.GOOGLE_GENERATIVE_AI_API_KEY, 'Requires GOOGLE_GENERATIVE_AI_API_KEY');
}
