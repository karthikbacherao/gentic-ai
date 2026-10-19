/**
 * @module askable/gemini-live/live-api-voice
 * Live API voice protocol profiles — frozen 2.5 + 3.1 + additive 3.8.
 */

export * from './capabilities';
export * from './constants';
export * from './resolve-profile';
export * from './types';
export * from './shared/ws-message-utils';

export { buildFlashLive25VoiceProxySetupMessage } from './flash-live-2_5/voice-proxy-setup';
export {
  buildFlashLive25VoiceProxyGreetingOnOpenMessages,
  shouldSendFlashLive25GreetingOnOpen,
  shouldSendFlashLive25GreetingOnSetupComplete,
} from './flash-live-2_5/voice-proxy-greeting';
export { buildFlashLive25GeminiConnectionSetupMessage } from './flash-live-2_5/gemini-connection-setup';
export {
  buildFlashLive25GeminiConnectionGreetingMessage,
  shouldSendFlashLive25GeminiConnectionGreetingOnFirstMessage,
  shouldSendFlashLive25GeminiConnectionGreetingOnSetupComplete,
} from './flash-live-2_5/gemini-connection-greeting';

export { buildFlashLive31VoiceProxySetupMessage } from './flash-live-3_1/voice-proxy-setup';
export {
  buildFlashLive31VoiceProxyGreetingAfterSetupMessages,
  shouldSendFlashLive31GreetingOnOpen,
  shouldSendFlashLive31GreetingOnSetupComplete,
} from './flash-live-3_1/voice-proxy-greeting';
export { buildFlashLive31GeminiConnectionSetupMessage } from './flash-live-3_1/gemini-connection-setup';
export {
  buildFlashLive31GeminiConnectionGreetingMessage,
  shouldSendFlashLive31GeminiConnectionGreetingOnFirstMessage,
  shouldSendFlashLive31GeminiConnectionGreetingOnSetupComplete,
} from './flash-live-3_1/gemini-connection-greeting';

export { buildFlashLive38VoiceProxySetupMessage } from './flash-live-3_8/voice-proxy-setup';
export {
  buildFlashLive38VoiceProxyGreetingAfterSetupMessages,
  shouldSendFlashLive38GreetingOnOpen,
  shouldSendFlashLive38GreetingOnSetupComplete,
} from './flash-live-3_8/voice-proxy-greeting';
export { buildFlashLive38GeminiConnectionSetupMessage } from './flash-live-3_8/gemini-connection-setup';
export {
  buildFlashLive38GeminiConnectionGreetingMessage,
  shouldSendFlashLive38GeminiConnectionGreetingOnFirstMessage,
  shouldSendFlashLive38GeminiConnectionGreetingOnSetupComplete,
} from './flash-live-3_8/gemini-connection-greeting';
export {
  applyFlashLive38ToolBehaviors,
  FLASH_LIVE_38_BLOCKING_TOOL_NAMES,
} from './flash-live-3_8/tool-declarations';

export {
  buildGeminiConnectionAudioMessageForProfile,
  buildGeminiConnectionAudioStreamEndMessageForProfile,
  buildGeminiConnectionTextMessageForProfile,
  canSendGeminiConnectionRealtimeInput,
  type GeminiConnectionRealtimeInputGate,
} from './shared/gemini-connection-realtime-input';

import type {
  GeminiConnectionWsSetupInput,
  LiveApiVoiceProtocolProfile,
  VoiceProxyWsSetupInput,
} from './types';
import { buildFlashLive25GeminiConnectionSetupMessage } from './flash-live-2_5/gemini-connection-setup';
import { buildFlashLive25GeminiConnectionGreetingMessage } from './flash-live-2_5/gemini-connection-greeting';
import { buildFlashLive31GeminiConnectionSetupMessage } from './flash-live-3_1/gemini-connection-setup';
import { buildFlashLive31GeminiConnectionGreetingMessage } from './flash-live-3_1/gemini-connection-greeting';
import { buildFlashLive31VoiceProxySetupMessage } from './flash-live-3_1/voice-proxy-setup';
import { buildFlashLive31VoiceProxyGreetingAfterSetupMessages } from './flash-live-3_1/voice-proxy-greeting';
import { buildFlashLive25VoiceProxySetupMessage } from './flash-live-2_5/voice-proxy-setup';
import { buildFlashLive38GeminiConnectionSetupMessage } from './flash-live-3_8/gemini-connection-setup';
import { buildFlashLive38GeminiConnectionGreetingMessage } from './flash-live-3_8/gemini-connection-greeting';
import { buildFlashLive38VoiceProxySetupMessage } from './flash-live-3_8/voice-proxy-setup';
import { buildFlashLive38VoiceProxyGreetingAfterSetupMessages } from './flash-live-3_8/voice-proxy-greeting';
import { applyFlashLive38ToolBehaviors } from './flash-live-3_8/tool-declarations';
import type { VoiceProxyGreetingInput } from './flash-live-3_8/voice-proxy-greeting';

function withProfileToolBehaviors(
  profile: LiveApiVoiceProtocolProfile,
  tools: VoiceProxyWsSetupInput['tools'] | GeminiConnectionWsSetupInput['tools'],
): VoiceProxyWsSetupInput['tools'] {
  if (profile === 'flash-live-3_8') {
    return applyFlashLive38ToolBehaviors(tools);
  }
  return tools;
}

export function buildVoiceProxySetupMessageForProfile(
  profile: LiveApiVoiceProtocolProfile,
  input: VoiceProxyWsSetupInput,
): { setup: Record<string, unknown> } {
  const nextInput: VoiceProxyWsSetupInput = {
    ...input,
    tools: withProfileToolBehaviors(profile, input.tools),
  };
  if (profile === 'flash-live-3_8') {
    return buildFlashLive38VoiceProxySetupMessage(nextInput);
  }
  if (profile === 'flash-live-3_1') {
    return buildFlashLive31VoiceProxySetupMessage(nextInput);
  }
  return buildFlashLive25VoiceProxySetupMessage(nextInput);
}

export function buildGeminiConnectionSetupMessageForProfile(
  profile: LiveApiVoiceProtocolProfile,
  input: GeminiConnectionWsSetupInput,
): { setup: Record<string, unknown> } {
  const nextInput: GeminiConnectionWsSetupInput = {
    ...input,
    tools: withProfileToolBehaviors(profile, input.tools),
  };
  if (profile === 'flash-live-3_8') {
    return buildFlashLive38GeminiConnectionSetupMessage(nextInput);
  }
  if (profile === 'flash-live-3_1') {
    return buildFlashLive31GeminiConnectionSetupMessage(nextInput);
  }
  return buildFlashLive25GeminiConnectionSetupMessage(nextInput);
}

export function buildVoiceProxyGreetingAfterSetupMessagesForProfile(
  profile: LiveApiVoiceProtocolProfile,
  input: VoiceProxyGreetingInput = {},
): Array<Record<string, unknown>> {
  if (profile === 'flash-live-3_8') {
    return buildFlashLive38VoiceProxyGreetingAfterSetupMessages(input);
  }
  if (profile === 'flash-live-3_1') {
    return buildFlashLive31VoiceProxyGreetingAfterSetupMessages(input);
  }
  return [];
}

export function buildGeminiConnectionGreetingMessageForProfile(
  profile: LiveApiVoiceProtocolProfile,
  text?: string,
): Record<string, unknown> {
  if (profile === 'flash-live-3_8') {
    return buildFlashLive38GeminiConnectionGreetingMessage(text);
  }
  if (profile === 'flash-live-3_1') {
    return buildFlashLive31GeminiConnectionGreetingMessage(text);
  }
  return buildFlashLive25GeminiConnectionGreetingMessage(text);
}
