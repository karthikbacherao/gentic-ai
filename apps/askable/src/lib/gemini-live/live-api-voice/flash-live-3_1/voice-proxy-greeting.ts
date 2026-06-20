/**
 * Flash Live 3.1 voice-proxy greeting — after setupComplete only; plain text (no activity wrap).
 */

import { LIVE_API_VOICE_GREETING_TEXT } from '../constants';

export type VoiceProxyGreetingInput = {
  text?: string;
};

/** Greeting for 3.1: single plain realtimeInput.text after setupComplete. */
export function buildFlashLive31VoiceProxyGreetingAfterSetupMessages(
  input: VoiceProxyGreetingInput = {},
): Array<Record<string, unknown>> {
  const text = (input.text ?? LIVE_API_VOICE_GREETING_TEXT).trim();
  if (!text) {
    return [];
  }
  return [{ realtimeInput: { text } }];
}

export function shouldSendFlashLive31GreetingOnOpen(): boolean {
  return false;
}

export function shouldSendFlashLive31GreetingOnSetupComplete(): boolean {
  return true;
}
