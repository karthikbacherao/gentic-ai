/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module askable/gemini-live/live-api-multimodal/flash-live-3_8/ws-greeting
 *
 * Flash Live 3.8 multimodal greeting — after setupComplete only; plain text realtimeInput.
 */

import { LIVE_API_MULTIMODAL_GREETING_TEXT } from '../constants';
import type { MultimodalGreetingInput } from '../types';

export function buildFlashLive38MultimodalGreetingAfterSetupMessages(
  input: MultimodalGreetingInput = {},
): Array<Record<string, unknown>> {
  const text = (input.text ?? LIVE_API_MULTIMODAL_GREETING_TEXT).trim();
  if (!text) {
    return [];
  }
  return [{ realtimeInput: { text } }];
}

export function shouldSendFlashLive38MultimodalGreetingOnOpen(): boolean {
  return false;
}

export function shouldSendFlashLive38MultimodalGreetingOnSetupComplete(): boolean {
  return true;
}
