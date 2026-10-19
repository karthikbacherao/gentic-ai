/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module askable/gemini-live/live-api-common
 *
 * Shared Gemini Live API wire helpers used by voice and multimodal qualifiers.
 */

import type { LiveApiVoiceProtocolProfile } from './live-api-voice/types';
import { requiresSetupCompleteBeforeRealtimeInput } from './live-api-voice/capabilities';

export {
  isLiveApiSetupCompleteMessage,
} from './live-api-voice/shared/ws-message-utils';

export {
  collectInlineAudioDataFromParts,
  collectTextFromParts,
  getModelTurnParts,
  getModelTurnPartsFromWsMessage,
  messageHasToolCall,
  type ModelTurnPart,
} from './live-audio';


export type LiveApiRealtimeInputGate = {
  setupSent: boolean;
  initialMessageSent: boolean;
};

/**
 * 3.1 / 3.8 Live API require setupComplete + greeting before any realtimeInput.
 * 2.5 allows realtimeInput after setup is sent.
 */
export function canSendLiveApiRealtimeInput(
  profile: LiveApiVoiceProtocolProfile,
  gate: LiveApiRealtimeInputGate,
): boolean {
  if (!gate.setupSent) return false;
  if (requiresSetupCompleteBeforeRealtimeInput(profile)) {
    return gate.initialMessageSent;
  }
  return true;
}

/** Build upstream `realtimeInput.text` message (camelCase wire format). */
export function buildLiveTextRealtimeInputMessage(text: string): Record<string, unknown> {
  return {
    realtimeInput: {
      text: text.trim(),
    },
  };
}

/** Build upstream video frame message for Live API (JPEG inline data). */
export function buildLiveVideoRealtimeInputMessage(
  base64Jpeg: string,
  mimeType = 'image/jpeg',
): Record<string, unknown> {
  return {
    realtimeInput: {
      video: {
        data: base64Jpeg,
        mimeType,
      },
    },
  };
}

/** Send live conversation text via sendRealtimeInput (3.1-compatible path). */
export async function sendLiveTextInput(
  session: {
    sendRealtimeInput: (input: { text: string }) => void | Promise<void>;
  },
  text: string,
): Promise<void> {
  const trimmed = text.trim();
  if (!trimmed) {
    return;
  }
  await session.sendRealtimeInput({ text: trimmed });
}

/** Send a single video frame via sendRealtimeInput. */
export async function sendLiveVideoInput(
  session: {
    sendRealtimeInput: (input: { video: { data: string; mimeType: string } }) => void | Promise<void>;
  },
  base64Jpeg: string,
  mimeType = 'image/jpeg',
): Promise<void> {
  const data = base64Jpeg.trim();
  if (!data) {
    return;
  }
  await session.sendRealtimeInput({ video: { data, mimeType } });
}
