/**
 * Frozen Flash Live 2.5 voice-proxy greeting — sent on geminiWs open (post-setup).
 */

import { LIVE_API_VOICE_GREETING_TEXT } from '../constants';

export type VoiceProxyGreetingInput = {
  text?: string;
  serverVadEnabled: boolean;
};

/** Greeting messages for 2.5: immediately after setup on WebSocket open. */
export function buildFlashLive25VoiceProxyGreetingOnOpenMessages(
  input: VoiceProxyGreetingInput,
): Array<Record<string, unknown>> {
  const text = (input.text ?? LIVE_API_VOICE_GREETING_TEXT).trim();
  if (!text) {
    return [];
  }

  const messages: Array<Record<string, unknown>> = [];
  if (input.serverVadEnabled) {
    messages.push({ realtimeInput: { activityStart: {} } });
  }
  messages.push({ realtimeInput: { text } });
  if (input.serverVadEnabled) {
    messages.push({ realtimeInput: { activityEnd: {} } });
  }
  return messages;
}

/** 2.5 sends greeting on open, not on setupComplete. */
export function shouldSendFlashLive25GreetingOnOpen(): boolean {
  return true;
}

export function shouldSendFlashLive25GreetingOnSetupComplete(): boolean {
  return false;
}
