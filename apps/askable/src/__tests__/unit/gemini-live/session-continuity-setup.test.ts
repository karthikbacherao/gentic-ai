/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 */

import { describe, expect, it } from 'vitest';

import {
  applyLiveSessionContinuityToSetup,
} from '@/lib/gemini-live/live-api-common-session-continuity';
import { buildFlashLive31VoiceProxySetupMessage } from '@/lib/gemini-live/live-api-voice/flash-live-3_1/voice-proxy-setup';
import { buildFlashLive31MultimodalWsSetupMessage } from '@/lib/gemini-live/live-api-multimodal/flash-live-3_1/ws-setup';

describe('applyLiveSessionContinuityToSetup', () => {
  it('adds empty sessionResumption on first connect', () => {
    const setup: Record<string, unknown> = {};
    applyLiveSessionContinuityToSetup(setup, {
      enableSessionResumption: true,
      enableContextWindowCompression: true,
    });
    expect(setup.sessionResumption).toEqual({});
    expect(setup.contextWindowCompression).toEqual({ slidingWindow: {} });
  });

  it('attaches resumption handle on resume', () => {
    const setup: Record<string, unknown> = {};
    applyLiveSessionContinuityToSetup(setup, {
      enableSessionResumption: true,
      resumptionHandle: 'handle-abc',
    });
    expect(setup.sessionResumption).toEqual({ handle: 'handle-abc' });
  });
});

describe('Live setup builders include continuity flags', () => {
  it('voice-proxy 3.1 setup', () => {
    const { setup } = buildFlashLive31VoiceProxySetupMessage({
      model: 'models/gemini-3.1-flash-live-preview',
      voiceName: 'Orus',
      systemInstructionText: 'You are helpful.',
      automaticActivityDetection: { disabled: false },
      enableSessionResumption: true,
      enableContextWindowCompression: true,
    });
    expect(setup.sessionResumption).toEqual({});
    expect(setup.contextWindowCompression).toEqual({ slidingWindow: {} });
  });

  it('multimodal 3.1 setup', () => {
    const { setup } = buildFlashLive31MultimodalWsSetupMessage({
      model: 'models/gemini-3.1-flash-live-preview',
      voiceName: 'Orus',
      systemInstructionText: 'You are helpful.',
      disableAutomaticActivityDetection: true,
      enableSessionResumption: true,
      resumptionHandle: 'h1',
      enableContextWindowCompression: true,
    });
    expect(setup.sessionResumption).toEqual({ handle: 'h1' });
  });
});
