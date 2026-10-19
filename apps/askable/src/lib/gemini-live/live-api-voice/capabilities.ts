/**
 * @module askable/gemini-live/live-api-voice/capabilities
 *
 * Capability matrix per Flash Live protocol profile (single source for tests/docs).
 */

import type { LiveApiVoiceProtocolProfile } from './types';

export type LiveApiVoiceThinkingConfigMode = 'thinkingBudget' | 'thinkingLevel' | 'omit';

export type LiveApiVoiceToolCallingMode =
  | 'sync-only'
  | 'async-default-with-blocking-opt-in'
  | 'optional-non-blocking';

export type LiveApiVoiceCapabilities = {
  requiresSetupCompleteBeforeRealtimeInput: boolean;
  multiPartServerEvents: boolean;
  thinkingConfig: LiveApiVoiceThinkingConfigMode;
  toolCalling: LiveApiVoiceToolCallingMode;
  proactiveAudio: 'unsupported' | 'always-on';
  affectiveDialog: 'unsupported' | 'removed';
  defaultTurnCoverage: 'activity-only' | 'audio-activity-and-video';
  interactionStatusRequired: boolean;
};

export const LIVE_API_VOICE_CAPABILITIES: Record<
  LiveApiVoiceProtocolProfile,
  LiveApiVoiceCapabilities
> = {
  'flash-live-2_5': {
    requiresSetupCompleteBeforeRealtimeInput: false,
    multiPartServerEvents: false,
    thinkingConfig: 'thinkingBudget',
    toolCalling: 'optional-non-blocking',
    proactiveAudio: 'unsupported',
    affectiveDialog: 'unsupported',
    defaultTurnCoverage: 'activity-only',
    interactionStatusRequired: false,
  },
  'flash-live-3_1': {
    requiresSetupCompleteBeforeRealtimeInput: true,
    multiPartServerEvents: true,
    thinkingConfig: 'thinkingLevel',
    toolCalling: 'sync-only',
    proactiveAudio: 'unsupported',
    affectiveDialog: 'unsupported',
    defaultTurnCoverage: 'audio-activity-and-video',
    interactionStatusRequired: false,
  },
  'flash-live-3_8': {
    requiresSetupCompleteBeforeRealtimeInput: true,
    multiPartServerEvents: true,
    thinkingConfig: 'omit',
    toolCalling: 'async-default-with-blocking-opt-in',
    proactiveAudio: 'always-on',
    affectiveDialog: 'removed',
    defaultTurnCoverage: 'audio-activity-and-video',
    interactionStatusRequired: false,
  },
};

export function getLiveApiVoiceCapabilities(
  profile: LiveApiVoiceProtocolProfile,
): LiveApiVoiceCapabilities {
  return LIVE_API_VOICE_CAPABILITIES[profile];
}

/** True when profile requires setupComplete + greeting before realtimeInput. */
export function requiresSetupCompleteBeforeRealtimeInput(
  profile: LiveApiVoiceProtocolProfile,
): boolean {
  return LIVE_API_VOICE_CAPABILITIES[profile].requiresSetupCompleteBeforeRealtimeInput;
}
