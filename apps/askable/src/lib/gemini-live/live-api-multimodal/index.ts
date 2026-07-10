/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module askable/gemini-live/live-api-multimodal
 *
 * Live API multimodal protocol profiles (text-primary + attachments + video).
 */

export * from './constants';
export * from './resolve-profile';
export * from './types';

export { buildFlashLive31MultimodalWsSetupMessage } from './flash-live-3_1/ws-setup';
export {
  buildFlashLive31MultimodalGreetingAfterSetupMessages,
  shouldSendFlashLive31MultimodalGreetingOnOpen,
  shouldSendFlashLive31MultimodalGreetingOnSetupComplete,
} from './flash-live-3_1/ws-greeting';
export * from './flash-live-3_1/ws-realtime-input';
export * from './flash-live-3_1/ws-attachment-handler';

import type { LiveApiMultimodalProtocolProfile, MultimodalGreetingInput, MultimodalWsSetupInput } from './types';
import { buildFlashLive31MultimodalWsSetupMessage } from './flash-live-3_1/ws-setup';
import { buildFlashLive31MultimodalGreetingAfterSetupMessages } from './flash-live-3_1/ws-greeting';

export function buildMultimodalWsSetupMessageForProfile(
  profile: LiveApiMultimodalProtocolProfile,
  input: MultimodalWsSetupInput,
): { setup: Record<string, unknown> } {
  if (profile !== 'flash-live-3_1') {
    throw new Error(`Unsupported multimodal profile: ${profile}`);
  }
  return buildFlashLive31MultimodalWsSetupMessage(input);
}

export function buildMultimodalGreetingAfterSetupMessagesForProfile(
  profile: LiveApiMultimodalProtocolProfile,
  input: MultimodalGreetingInput = {},
): Array<Record<string, unknown>> {
  if (profile !== 'flash-live-3_1') {
    throw new Error(`Unsupported multimodal profile: ${profile}`);
  }
  return buildFlashLive31MultimodalGreetingAfterSetupMessages(input);
}
