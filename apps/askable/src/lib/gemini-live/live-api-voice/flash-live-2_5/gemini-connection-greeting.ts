/**
 * Frozen Flash Live 2.5 gemini-connection greeting — first Gemini message, snake_case realtime_input.
 */

import { LIVE_API_VOICE_GREETING_TEXT } from '../constants';

export function buildFlashLive25GeminiConnectionGreetingMessage(
  text: string = LIVE_API_VOICE_GREETING_TEXT,
): Record<string, unknown> {
  return {
    realtime_input: {
      text,
    },
  };
}

export function shouldSendFlashLive25GeminiConnectionGreetingOnFirstMessage(): boolean {
  return true;
}

export function shouldSendFlashLive25GeminiConnectionGreetingOnSetupComplete(): boolean {
  return false;
}
