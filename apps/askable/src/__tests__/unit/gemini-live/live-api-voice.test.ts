/**
 * Sprint 5 — Live API voice protocol profiles (TC-U-13..TC-U-15).
 */

import { describe, expect, it, vi, afterEach } from 'vitest';

import {
  DEFAULT_ASKABLE_LIVE_API_VOICE_MODEL_ID,
  ROLLBACK_ASKABLE_LIVE_API_VOICE_MODEL_ID,
  TARGET_ASKABLE_LIVE_API_VOICE_MODEL_ID,
} from '@/lib/config/ai';
import {
  applyFlashLive38ToolBehaviors,
  buildFlashLive25GeminiConnectionSetupMessage,
  buildFlashLive25VoiceProxySetupMessage,
  buildFlashLive31GeminiConnectionGreetingMessage,
  buildFlashLive31VoiceProxyGreetingAfterSetupMessages,
  buildFlashLive31VoiceProxySetupMessage,
  buildFlashLive38VoiceProxySetupMessage,
  buildGeminiConnectionSetupMessageForProfile,
  buildVoiceProxySetupMessageForProfile,
  isLiveApiSetupCompleteMessage,
  requiresSetupCompleteBeforeRealtimeInput,
  resolveLiveApiVoiceProtocolProfile,
} from '@/lib/gemini-live/live-api-voice';

const baseVoiceProxyInput = {
  model: 'models/gemini-2.5-flash-native-audio-preview-12-2025',
  voiceName: 'Orus',
  systemInstructionText: 'You are a helpful assistant.',
  automaticActivityDetection: {
    disabled: false,
    startOfSpeechSensitivity: 'START_SENSITIVITY_HIGH',
    endOfSpeechSensitivity: 'END_SENSITIVITY_HIGH',
    prefixPaddingMs: 20,
    silenceDurationMs: 200,
  },
};

describe('live-api-voice (Sprint 5)', () => {
  describe('TC-U-13: setup builders emit camelCase; 3.1 adds thinkingConfig', () => {
    it('flash-live-2_5 voice-proxy setup matches frozen production shape', () => {
      const { setup } = buildFlashLive25VoiceProxySetupMessage(baseVoiceProxyInput);

      expect(setup).toMatchObject({
        model: baseVoiceProxyInput.model,
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        generationConfig: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Orus' },
            },
          },
        },
        realtimeInputConfig: {
          automaticActivityDetection: baseVoiceProxyInput.automaticActivityDetection,
        },
        systemInstruction: {
          parts: [{ text: baseVoiceProxyInput.systemInstructionText }],
        },
      });
      expect(setup.generationConfig).not.toHaveProperty('thinkingConfig');
    });

    it('flash-live-3_1 voice-proxy setup adds thinkingConfig MINIMAL', () => {
      const { setup } = buildFlashLive31VoiceProxySetupMessage({
        ...baseVoiceProxyInput,
        model: `models/${DEFAULT_ASKABLE_LIVE_API_VOICE_MODEL_ID}`,
      });

      expect(setup.generationConfig).toMatchObject({
        responseModalities: ['AUDIO'],
        thinkingConfig: { thinkingLevel: 'MINIMAL', includeThoughts: false },
      });
    });

    it('router dispatches setup by profile', () => {
      const setup25 = buildVoiceProxySetupMessageForProfile('flash-live-2_5', baseVoiceProxyInput);
      const setup31 = buildVoiceProxySetupMessageForProfile('flash-live-3_1', {
        ...baseVoiceProxyInput,
        model: `models/${DEFAULT_ASKABLE_LIVE_API_VOICE_MODEL_ID}`,
      });

      expect(setup25.setup.generationConfig).not.toHaveProperty('thinkingConfig');
      expect(setup31.setup.generationConfig).toHaveProperty('thinkingConfig');
    });

    it('flash-live-2_5 gemini-connection setup uses snake_case generation_config', () => {
      const { setup } = buildFlashLive25GeminiConnectionSetupMessage({
        model: baseVoiceProxyInput.model,
        voiceName: 'Orus',
        systemInstruction: { parts: [{ text: 'prompt' }] },
      });

      expect(setup).toHaveProperty('generation_config');
      expect(setup).toHaveProperty('system_instruction');
      expect(setup).not.toHaveProperty('generationConfig');
    });

    it('flash-live-3_1 gemini-connection setup uses camelCase generationConfig', () => {
      const { setup } = buildGeminiConnectionSetupMessageForProfile('flash-live-3_1', {
        model: `models/${DEFAULT_ASKABLE_LIVE_API_VOICE_MODEL_ID}`,
        voiceName: 'Orus',
        systemInstruction: { parts: [{ text: 'prompt' }] },
      });

      expect(setup).toHaveProperty('generationConfig');
      expect(setup.generationConfig).toMatchObject({
        thinkingConfig: { thinkingLevel: 'MINIMAL', includeThoughts: false },
      });
    });
  });

  describe('TC-U-14: 3.1 greeting is plain realtimeInput.text (no activity markers)', () => {
    it('buildFlashLive31VoiceProxyGreetingAfterSetupMessages sends single plain text message', () => {
      const messages = buildFlashLive31VoiceProxyGreetingAfterSetupMessages();
      expect(messages).toHaveLength(1);
      expect(messages[0]).toEqual({
        realtimeInput: {
          text: expect.stringContaining('connected with the user'),
        },
      });
      expect(messages[0].realtimeInput).not.toHaveProperty('activityStart');
      expect(messages[0].realtimeInput).not.toHaveProperty('activityEnd');
    });

    it('buildFlashLive31GeminiConnectionGreetingMessage uses camelCase realtimeInput', () => {
      expect(buildFlashLive31GeminiConnectionGreetingMessage()).toEqual({
        realtimeInput: {
          text: expect.stringContaining('connected with the user'),
        },
      });
    });
  });

  describe('TC-U-15: isLiveApiSetupCompleteMessage', () => {
    it('detects setupComplete and setup_complete', () => {
      expect(isLiveApiSetupCompleteMessage({ setupComplete: {} })).toBe(true);
      expect(isLiveApiSetupCompleteMessage({ setup_complete: {} })).toBe(true);
      expect(isLiveApiSetupCompleteMessage({ serverContent: {} })).toBe(false);
    });
  });

  describe('resolveLiveApiVoiceProtocolProfile', () => {
    it('maps 3.8 target, 3.1 default, and 2.5 rollback to their profiles', () => {
      expect(
        resolveLiveApiVoiceProtocolProfile(`models/${TARGET_ASKABLE_LIVE_API_VOICE_MODEL_ID}`),
      ).toBe('flash-live-3_8');
      expect(
        resolveLiveApiVoiceProtocolProfile(`models/${DEFAULT_ASKABLE_LIVE_API_VOICE_MODEL_ID}`),
      ).toBe('flash-live-3_1');
      expect(
        resolveLiveApiVoiceProtocolProfile(`models/${ROLLBACK_ASKABLE_LIVE_API_VOICE_MODEL_ID}`),
      ).toBe('flash-live-2_5');
      expect(resolveLiveApiVoiceProtocolProfile('models/gemini-2.5-flash')).toBe('flash-live-2_5');
      expect(resolveLiveApiVoiceProtocolProfile('models/gemini-3.8-live')).toBe('flash-live-3_8');
      expect(requiresSetupCompleteBeforeRealtimeInput('flash-live-3_8')).toBe(true);
      expect(requiresSetupCompleteBeforeRealtimeInput('flash-live-3_1')).toBe(true);
      expect(requiresSetupCompleteBeforeRealtimeInput('flash-live-2_5')).toBe(false);
    });
  });

  describe('TC-U-38: flash-live-3_8 setup omits thinkingConfig; tools get behaviors', () => {
    it('voice-proxy setup has no thinkingConfig', () => {
      const { setup } = buildFlashLive38VoiceProxySetupMessage({
        ...baseVoiceProxyInput,
        model: `models/${TARGET_ASKABLE_LIVE_API_VOICE_MODEL_ID}`,
      });
      expect(setup.generationConfig).toMatchObject({
        responseModalities: ['AUDIO'],
      });
      expect(setup.generationConfig).not.toHaveProperty('thinkingConfig');
    });

    it('router dispatches 3.8 setup without thinkingConfig', () => {
      const { setup } = buildVoiceProxySetupMessageForProfile('flash-live-3_8', {
        ...baseVoiceProxyInput,
        model: `models/${TARGET_ASKABLE_LIVE_API_VOICE_MODEL_ID}`,
        tools: [
          {
            functionDeclarations: [
              { name: 'submit_user_email' },
              { name: 'lookup_catalog' },
            ],
          },
        ],
      });
      expect(setup.generationConfig).not.toHaveProperty('thinkingConfig');
      const decls = (setup.tools as Array<{ functionDeclarations: Array<{ name: string; behavior?: string }> }>)[0]
        .functionDeclarations;
      expect(decls.find((d) => d.name === 'submit_user_email')?.behavior).toBe('BLOCKING');
      expect(decls.find((d) => d.name === 'lookup_catalog')?.behavior).toBe('NON_BLOCKING');
    });

    it('applyFlashLive38ToolBehaviors marks critical tools BLOCKING', () => {
      const tools = applyFlashLive38ToolBehaviors([
        {
          functionDeclarations: [
            { name: 'submit_user_email' },
            { name: 'send_collected_data' },
            { name: 'search_kb' },
          ],
        },
      ]);
      expect(tools?.[0].functionDeclarations.map((d) => [d.name, d.behavior])).toEqual([
        ['submit_user_email', 'BLOCKING'],
        ['send_collected_data', 'BLOCKING'],
        ['search_kb', 'NON_BLOCKING'],
      ]);
    });

    it('gemini-connection 3.8 setup uses camelCase without thinkingConfig', () => {
      const { setup } = buildGeminiConnectionSetupMessageForProfile('flash-live-3_8', {
        model: `models/${TARGET_ASKABLE_LIVE_API_VOICE_MODEL_ID}`,
        voiceName: 'Orus',
        systemInstruction: { parts: [{ text: 'prompt' }] },
      });
      expect(setup).toHaveProperty('generationConfig');
      expect(setup.generationConfig).not.toHaveProperty('thinkingConfig');
    });
  });

  describe('S5-8: env aliases in ai.ts', () => {
    const envKeys = [
      'ASKABLE_LIVE_API_VOICE_MODEL_ID',
      'ASKABLE_NATIVE_AUDIO_MODEL_ID',
      'NEXT_PUBLIC_ASKABLE_LIVE_API_VOICE_MODEL_ID',
      'NEXT_PUBLIC_ASKABLE_NATIVE_AUDIO_MODEL_ID',
    ] as const;

    afterEach(() => {
      for (const key of envKeys) {
        delete process.env[key];
      }
      vi.resetModules();
    });

    it('ASKABLE_LIVE_API_VOICE_MODEL_ID defaults to 3.1 when env unset', async () => {
      for (const key of envKeys) {
        delete process.env[key];
      }
      vi.resetModules();
      const { ASKABLE_LIVE_API_VOICE_MODEL_ID, DEFAULT_ASKABLE_LIVE_API_VOICE_MODEL_ID } =
        await import('@/lib/config/ai');
      expect(ASKABLE_LIVE_API_VOICE_MODEL_ID).toBe(DEFAULT_ASKABLE_LIVE_API_VOICE_MODEL_ID);
    });

    it('prefers ASKABLE_LIVE_API_VOICE_MODEL_ID over legacy alias', async () => {
      process.env.ASKABLE_LIVE_API_VOICE_MODEL_ID = 'gemini-3.1-flash-live-preview';
      process.env.ASKABLE_NATIVE_AUDIO_MODEL_ID = 'gemini-2.5-flash-native-audio-preview-12-2025';
      vi.resetModules();
      const { ASKABLE_LIVE_API_VOICE_MODEL_ID } = await import('@/lib/config/ai');
      expect(ASKABLE_LIVE_API_VOICE_MODEL_ID).toBe('gemini-3.1-flash-live-preview');
    });
  });

  describe('TC-U-17: gemini-connection realtime input wire format (telephony path)', () => {
    it('flash-live-2_5 uses snake_case media_chunks', async () => {
      const { buildGeminiConnectionAudioMessageForProfile } = await import(
        '@/lib/gemini-live/live-api-voice'
      );
      expect(
        buildGeminiConnectionAudioMessageForProfile('flash-live-2_5', 'abc', 16000),
      ).toEqual({
        realtime_input: {
          media_chunks: [{ mime_type: 'audio/pcm;rate=16000', data: 'abc' }],
        },
      });
    });

    it('flash-live-3_1 uses camelCase realtimeInput.audio', async () => {
      const {
        buildGeminiConnectionAudioMessageForProfile,
        canSendGeminiConnectionRealtimeInput,
      } = await import('@/lib/gemini-live/live-api-voice');
      expect(
        buildGeminiConnectionAudioMessageForProfile('flash-live-3_1', 'abc', 16000),
      ).toEqual({
        realtimeInput: {
          audio: { data: 'abc', mimeType: 'audio/pcm;rate=16000' },
        },
      });
      expect(
        canSendGeminiConnectionRealtimeInput('flash-live-3_1', {
          setupSent: true,
          initialMessageSent: false,
        }),
      ).toBe(false);
      expect(
        canSendGeminiConnectionRealtimeInput('flash-live-3_1', {
          setupSent: true,
          initialMessageSent: true,
        }),
      ).toBe(true);
    });

    it('flash-live-3_8 uses camelCase realtimeInput.audio and setupComplete gate', async () => {
      const {
        buildGeminiConnectionAudioMessageForProfile,
        canSendGeminiConnectionRealtimeInput,
      } = await import('@/lib/gemini-live/live-api-voice');
      expect(
        buildGeminiConnectionAudioMessageForProfile('flash-live-3_8', 'abc', 16000),
      ).toEqual({
        realtimeInput: {
          audio: { data: 'abc', mimeType: 'audio/pcm;rate=16000' },
        },
      });
      expect(
        canSendGeminiConnectionRealtimeInput('flash-live-3_8', {
          setupSent: true,
          initialMessageSent: false,
        }),
      ).toBe(false);
      expect(
        canSendGeminiConnectionRealtimeInput('flash-live-3_8', {
          setupSent: true,
          initialMessageSent: true,
        }),
      ).toBe(true);
    });
  });
});
