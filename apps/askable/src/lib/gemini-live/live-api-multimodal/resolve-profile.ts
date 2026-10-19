/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module askable/gemini-live/live-api-multimodal/resolve-profile
 */

import {
  TARGET_FLASH_LIVE_31_MODEL_SUFFIX,
  TARGET_FLASH_LIVE_38_MODEL_SUFFIX,
} from '../live-api-voice/constants';
import type { LiveApiMultimodalProtocolProfile } from './types';

export function normalizeLiveApiMultimodalModelId(modelId: string): string {
  return modelId.replace(/^models\//, '').trim();
}

/** True when model id is Gemini 3.8 Live. */
export function isFlashLive38MultimodalModel(modelId: string): boolean {
  const normalized = normalizeLiveApiMultimodalModelId(modelId).toLowerCase();
  if (normalized === TARGET_FLASH_LIVE_38_MODEL_SUFFIX) {
    return true;
  }
  return normalized.includes('3.8') && normalized.includes('live');
}

/** True when model id is the 3.1 Flash Live multimodal target. */
export function isFlashLive31MultimodalModel(modelId: string): boolean {
  const normalized = normalizeLiveApiMultimodalModelId(modelId).toLowerCase();
  if (normalized === TARGET_FLASH_LIVE_31_MODEL_SUFFIX) {
    return true;
  }
  return normalized.includes('3.1') && normalized.includes('live');
}

/**
 * Resolve Live API multimodal wire protocol profile from session model id.
 * Supports flash-live-3_1 and flash-live-3_8.
 */
export function resolveLiveApiMultimodalProfile(
  modelId: string,
): LiveApiMultimodalProtocolProfile {
  if (isFlashLive38MultimodalModel(modelId)) {
    return 'flash-live-3_8';
  }
  if (isFlashLive31MultimodalModel(modelId)) {
    return 'flash-live-3_1';
  }
  throw new Error(
    `Unsupported multimodal Live API model: ${normalizeLiveApiMultimodalModelId(modelId)}`,
  );
}
