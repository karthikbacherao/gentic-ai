/**
 * @module askable/gemini-live/live-api-voice/shared/ws-message-utils
 */

/** True when Gemini acknowledges BidiGenerateContent setup on the raw WebSocket. */
export function isLiveApiSetupCompleteMessage(message: Record<string, unknown>): boolean {
  return !!(message.setupComplete ?? message.setup_complete);
}
