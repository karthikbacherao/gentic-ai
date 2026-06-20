/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module askable/gemini-live/gemini-connection-audio-forward
 *
 * Pure audio-forwarding logic shared with gemini-connection.ts (testable for TC-I-02).
 */

import {
  collectInlineAudioDataFromParts,
  getModelTurnPartsFromWsMessage,
  messageHasToolCall,
  shouldPlayModelTurnAudio,
} from './native-audio-live';

export type GeminiConnectionAudioCallbacks = {
  onAudioReceived: (audioData: string, mimeType: string) => void;
};

/**
 * Forward all inline audio chunks from a Gemini WS message (multi-part safe).
 * Skips audio when a tool call is in flight or present on the same message.
 */
export function forwardGeminiConnectionModelTurnAudio(
  message: Record<string, unknown>,
  callbacks: GeminiConnectionAudioCallbacks,
  toolInFlight = false,
): string[] {
  const hasToolCall = messageHasToolCall(message as Parameters<typeof messageHasToolCall>[0]);
  if (!shouldPlayModelTurnAudio(toolInFlight, hasToolCall)) {
    return [];
  }

  const parts = getModelTurnPartsFromWsMessage(message);
  const audioDataList = collectInlineAudioDataFromParts(parts);

  for (const audioData of audioDataList) {
    try {
      callbacks.onAudioReceived(audioData, 'audio/pcm');
    } catch {
      // Caller may log; keep forwarding loop resilient.
    }
  }

  return audioDataList;
}
