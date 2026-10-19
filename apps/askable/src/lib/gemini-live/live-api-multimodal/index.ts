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

export { buildFlashLive38MultimodalWsSetupMessage } from './flash-live-3_8/ws-setup';
export {
  buildFlashLive38MultimodalGreetingAfterSetupMessages,
  shouldSendFlashLive38MultimodalGreetingOnOpen,
  shouldSendFlashLive38MultimodalGreetingOnSetupComplete,
} from './flash-live-3_8/ws-greeting';
export { buildFlashLive38MultimodalTextMessage } from './flash-live-3_8/ws-realtime-input';
export { buildFlashLive38AttachmentForwardPlan } from './flash-live-3_8/ws-attachment-handler';

import type { LiveApiMultimodalProtocolProfile, MultimodalGreetingInput, MultimodalWsSetupInput } from './types';
import { buildFlashLive31MultimodalWsSetupMessage } from './flash-live-3_1/ws-setup';
import { buildFlashLive31MultimodalGreetingAfterSetupMessages } from './flash-live-3_1/ws-greeting';
import { buildFlashLive38MultimodalWsSetupMessage } from './flash-live-3_8/ws-setup';
import { buildFlashLive38MultimodalGreetingAfterSetupMessages } from './flash-live-3_8/ws-greeting';
import { applyFlashLive38ToolBehaviors } from '../live-api-voice/flash-live-3_8/tool-declarations';

export function buildMultimodalWsSetupMessageForProfile(
  profile: LiveApiMultimodalProtocolProfile,
  input: MultimodalWsSetupInput,
): { setup: Record<string, unknown> } {
  const nextInput: MultimodalWsSetupInput =
    profile === 'flash-live-3_8'
      ? { ...input, tools: applyFlashLive38ToolBehaviors(input.tools) }
      : input;

  if (profile === 'flash-live-3_8') {
    return buildFlashLive38MultimodalWsSetupMessage(nextInput);
  }
  if (profile === 'flash-live-3_1') {
    return buildFlashLive31MultimodalWsSetupMessage(nextInput);
  }
  throw new Error(`Unsupported multimodal profile: ${profile}`);
}

export function buildMultimodalGreetingAfterSetupMessagesForProfile(
  profile: LiveApiMultimodalProtocolProfile,
  input: MultimodalGreetingInput = {},
): Array<Record<string, unknown>> {
  if (profile === 'flash-live-3_8') {
    return buildFlashLive38MultimodalGreetingAfterSetupMessages(input);
  }
  if (profile === 'flash-live-3_1') {
    return buildFlashLive31MultimodalGreetingAfterSetupMessages(input);
  }
  throw new Error(`Unsupported multimodal profile: ${profile}`);
}
