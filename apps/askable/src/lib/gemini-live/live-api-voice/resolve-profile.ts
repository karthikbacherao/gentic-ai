/**
 * @module askable/gemini-live/live-api-voice/resolve-profile
 */

import { TARGET_FLASH_LIVE_31_MODEL_SUFFIX } from './constants';
import type { LiveApiVoiceProtocolProfile } from './types';

export function normalizeLiveApiVoiceModelId(modelId: string): string {
  return modelId.replace(/^models\//, '').trim();
}

/** True when model id is the 3.1 Flash Live migration target. */
export function isFlashLive31Model(modelId: string): boolean {
  const normalized = normalizeLiveApiVoiceModelId(modelId).toLowerCase();
  if (normalized === TARGET_FLASH_LIVE_31_MODEL_SUFFIX) {
    return true;
  }
  return normalized.includes('3.1') && normalized.includes('live');
}

/**
 * Resolve Live API voice wire protocol profile from session model id.
 * Default: flash-live-2_5 (production).
 */
export function resolveLiveApiVoiceProtocolProfile(
  modelId: string,
): LiveApiVoiceProtocolProfile {
  return isFlashLive31Model(modelId) ? 'flash-live-3_1' : 'flash-live-2_5';
}
