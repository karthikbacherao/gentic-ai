/**
 * @module askable/gemini-live/live-api-voice/resolve-profile
 */

import {
  TARGET_FLASH_LIVE_31_MODEL_SUFFIX,
  TARGET_FLASH_LIVE_38_MODEL_SUFFIX,
} from './constants';
import type { LiveApiVoiceProtocolProfile } from './types';

export function normalizeLiveApiVoiceModelId(modelId: string): string {
  return modelId.replace(/^models\//, '').trim();
}

/** True when model id is Gemini 3.8 Live. */
export function isFlashLive38Model(modelId: string): boolean {
  const normalized = normalizeLiveApiVoiceModelId(modelId).toLowerCase();
  if (normalized === TARGET_FLASH_LIVE_38_MODEL_SUFFIX) {
    return true;
  }
  // Match gemini-3.8-live and gemini-3.8-live-extended-thinking
  return normalized.includes('3.8') && normalized.includes('live');
}

/** True when model id is the 3.1 Flash Live migration / rollback target. */
export function isFlashLive31Model(modelId: string): boolean {
  const normalized = normalizeLiveApiVoiceModelId(modelId).toLowerCase();
  if (normalized === TARGET_FLASH_LIVE_31_MODEL_SUFFIX) {
    return true;
  }
  return normalized.includes('3.1') && normalized.includes('live');
}

/**
 * Resolve Live API voice wire protocol profile from session model id.
 * Default: flash-live-2_5 (legacy rollback).
 */
export function resolveLiveApiVoiceProtocolProfile(
  modelId: string,
): LiveApiVoiceProtocolProfile {
  if (isFlashLive38Model(modelId)) {
    return 'flash-live-3_8';
  }
  if (isFlashLive31Model(modelId)) {
    return 'flash-live-3_1';
  }
  return 'flash-live-2_5';
}
