/**
 * Profile router for gemini-connection upstream realtimeInput messages.
 */

import { requiresSetupCompleteBeforeRealtimeInput } from '../capabilities';
import type { LiveApiVoiceProtocolProfile } from '../types';
import {
  buildFlashLive25GeminiConnectionAudioMessage,
  buildFlashLive25GeminiConnectionAudioStreamEndMessage,
  buildFlashLive25GeminiConnectionTextMessage,
} from '../flash-live-2_5/gemini-connection-realtime-input';
import {
  buildFlashLive31GeminiConnectionAudioMessage,
  buildFlashLive31GeminiConnectionAudioStreamEndMessage,
  buildFlashLive31GeminiConnectionTextMessage,
} from '../flash-live-3_1/gemini-connection-realtime-input';
import {
  buildFlashLive38GeminiConnectionAudioMessage,
  buildFlashLive38GeminiConnectionAudioStreamEndMessage,
  buildFlashLive38GeminiConnectionTextMessage,
} from '../flash-live-3_8/gemini-connection-realtime-input';

export type GeminiConnectionRealtimeInputGate = {
  setupSent: boolean;
  initialMessageSent: boolean;
};

/** 3.1 / 3.8 require setupComplete + greeting before any realtimeInput (audio/text). */
export function canSendGeminiConnectionRealtimeInput(
  profile: LiveApiVoiceProtocolProfile,
  gate: GeminiConnectionRealtimeInputGate,
): boolean {
  if (!gate.setupSent) return false;
  if (requiresSetupCompleteBeforeRealtimeInput(profile)) {
    return gate.initialMessageSent;
  }
  return true;
}

export function buildGeminiConnectionAudioMessageForProfile(
  profile: LiveApiVoiceProtocolProfile,
  audioData: string,
  sampleRate: number,
): Record<string, unknown> {
  if (profile === 'flash-live-3_8') {
    return buildFlashLive38GeminiConnectionAudioMessage(audioData, sampleRate);
  }
  if (profile === 'flash-live-3_1') {
    return buildFlashLive31GeminiConnectionAudioMessage(audioData, sampleRate);
  }
  return buildFlashLive25GeminiConnectionAudioMessage(audioData, sampleRate);
}

export function buildGeminiConnectionTextMessageForProfile(
  profile: LiveApiVoiceProtocolProfile,
  text: string,
): Record<string, unknown> {
  if (profile === 'flash-live-3_8') {
    return buildFlashLive38GeminiConnectionTextMessage(text);
  }
  if (profile === 'flash-live-3_1') {
    return buildFlashLive31GeminiConnectionTextMessage(text);
  }
  return buildFlashLive25GeminiConnectionTextMessage(text);
}

export function buildGeminiConnectionAudioStreamEndMessageForProfile(
  profile: LiveApiVoiceProtocolProfile,
): Record<string, unknown> {
  if (profile === 'flash-live-3_8') {
    return buildFlashLive38GeminiConnectionAudioStreamEndMessage();
  }
  if (profile === 'flash-live-3_1') {
    return buildFlashLive31GeminiConnectionAudioStreamEndMessage();
  }
  return buildFlashLive25GeminiConnectionAudioStreamEndMessage();
}
