/**
 * Flash Live 3.1 gemini-connection greeting — after setupComplete, camelCase realtimeInput.
 */

import { LIVE_API_VOICE_GREETING_TEXT } from '../constants';

export function buildFlashLive31GeminiConnectionGreetingMessage(
  text: string = LIVE_API_VOICE_GREETING_TEXT,
): Record<string, unknown> {
  return {
    realtimeInput: {
      text,
    },
  };
}

export function shouldSendFlashLive31GeminiConnectionGreetingOnFirstMessage(): boolean {
  return false;
}

export function shouldSendFlashLive31GeminiConnectionGreetingOnSetupComplete(): boolean {
  return true;
}
