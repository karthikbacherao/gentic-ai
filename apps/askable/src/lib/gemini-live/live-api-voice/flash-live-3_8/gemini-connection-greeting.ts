/**
 * Flash Live 3.8 gemini-connection greeting — after setupComplete, camelCase realtimeInput.
 */

import { LIVE_API_VOICE_GREETING_TEXT } from '../constants';

export function buildFlashLive38GeminiConnectionGreetingMessage(
  text: string = LIVE_API_VOICE_GREETING_TEXT,
): Record<string, unknown> {
  return {
    realtimeInput: {
      text,
    },
  };
}

export function shouldSendFlashLive38GeminiConnectionGreetingOnFirstMessage(): boolean {
  return false;
}

export function shouldSendFlashLive38GeminiConnectionGreetingOnSetupComplete(): boolean {
  return true;
}
