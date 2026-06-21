/**
 * Profile router for gemini-connection upstream realtimeInput messages.
 */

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

export type GeminiConnectionRealtimeInputGate = {
  setupSent: boolean;
  initialMessageSent: boolean;
};

/** 3.1 requires setupComplete + greeting before any realtimeInput (audio/text). */
export function canSendGeminiConnectionRealtimeInput(
  profile: LiveApiVoiceProtocolProfile,
  gate: GeminiConnectionRealtimeInputGate,
): boolean {
  if (!gate.setupSent) return false;
  if (profile === 'flash-live-3_1') return gate.initialMessageSent;
  return true;
}

export function buildGeminiConnectionAudioMessageForProfile(
  profile: LiveApiVoiceProtocolProfile,
  audioData: string,
  sampleRate: number,
): Record<string, unknown> {
  return profile === 'flash-live-3_1'
    ? buildFlashLive31GeminiConnectionAudioMessage(audioData, sampleRate)
    : buildFlashLive25GeminiConnectionAudioMessage(audioData, sampleRate);
}

export function buildGeminiConnectionTextMessageForProfile(
  profile: LiveApiVoiceProtocolProfile,
  text: string,
): Record<string, unknown> {
  return profile === 'flash-live-3_1'
    ? buildFlashLive31GeminiConnectionTextMessage(text)
    : buildFlashLive25GeminiConnectionTextMessage(text);
}

export function buildGeminiConnectionAudioStreamEndMessageForProfile(
  profile: LiveApiVoiceProtocolProfile,
): Record<string, unknown> {
  return profile === 'flash-live-3_1'
    ? buildFlashLive31GeminiConnectionAudioStreamEndMessage()
    : buildFlashLive25GeminiConnectionAudioStreamEndMessage();
}
