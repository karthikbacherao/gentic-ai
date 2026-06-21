/**
 * @module askable/gemini-live/live-api-voice
 * Live API voice protocol profiles — frozen 2.5 + additive 3.1 (Sprint 5).
 */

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

export {
  buildGeminiConnectionAudioMessageForProfile,
  buildGeminiConnectionAudioStreamEndMessageForProfile,
  buildGeminiConnectionTextMessageForProfile,
  canSendGeminiConnectionRealtimeInput,
  type GeminiConnectionRealtimeInputGate,
} from './shared/gemini-connection-realtime-input';

import type { GeminiConnectionWsSetupInput, LiveApiVoiceProtocolProfile, VoiceProxyWsSetupInput } from './types';
import { buildFlashLive25GeminiConnectionSetupMessage } from './flash-live-2_5/gemini-connection-setup';
import { buildFlashLive31GeminiConnectionSetupMessage } from './flash-live-3_1/gemini-connection-setup';
import { buildFlashLive25VoiceProxySetupMessage } from './flash-live-2_5/voice-proxy-setup';
import { buildFlashLive31VoiceProxySetupMessage } from './flash-live-3_1/voice-proxy-setup';

export function buildVoiceProxySetupMessageForProfile(
  profile: LiveApiVoiceProtocolProfile,
  input: VoiceProxyWsSetupInput,
): { setup: Record<string, unknown> } {
  return profile === 'flash-live-3_1'
    ? buildFlashLive31VoiceProxySetupMessage(input)
    : buildFlashLive25VoiceProxySetupMessage(input);
}

export function buildGeminiConnectionSetupMessageForProfile(
  profile: LiveApiVoiceProtocolProfile,
  input: GeminiConnectionWsSetupInput,
): { setup: Record<string, unknown> } {
  return profile === 'flash-live-3_1'
    ? buildFlashLive31GeminiConnectionSetupMessage(input)
    : buildFlashLive25GeminiConnectionSetupMessage(input);
}
