/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module askable/websocket/protocols/qualifier-router
 *
 * Session qualifier routing for voice-proxy (live-api-voice vs live-api-multimodal).
 */

export type SessionQualifier = 'live-api-voice' | 'live-api-multimodal';

export type QualifierSession = {
  qualifier?: string;
  textModeSuppressAudio?: boolean;
};

export function resolveSessionQualifier(session: QualifierSession): SessionQualifier {
  return session.qualifier === 'live-api-multimodal' ? 'live-api-multimodal' : 'live-api-voice';
}

export function isMultimodalSession(session: QualifierSession): boolean {
  return resolveSessionQualifier(session) === 'live-api-multimodal';
}

export function shouldHandleClientText(session: QualifierSession): boolean {
  return isMultimodalSession(session);
}

/** Default true for multimodal text sessions — suppress spoken audio playback on client. */
export function shouldSuppressAgentAudio(session: QualifierSession): boolean {
  if (!isMultimodalSession(session)) {
    return false;
  }
  return session.textModeSuppressAudio !== false;
}
