/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module askable/gemini-live/live-api-multimodal/flash-live-3_1/ws-setup
 *
 * Flash Live 3.1 multimodal WS setup — AUDIO + outputAudioTranscription for text-mode UI.
 */

import { applyLiveSessionContinuityToSetup } from '../../live-api-common-session-continuity';
import type { MultimodalWsSetupInput } from '../types';

export function buildFlashLive31MultimodalWsSetupMessage(
  input: MultimodalWsSetupInput,
): { setup: Record<string, unknown> } {
  const setup: Record<string, unknown> = {
    model: input.model,
    inputAudioTranscription: {},
    outputAudioTranscription: {},
    generationConfig: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: input.voiceName || 'Orus' },
        },
      },
      thinkingConfig: {
        thinkingLevel: 'MINIMAL',
        includeThoughts: false,
      },
    },
    realtimeInputConfig: {
      automaticActivityDetection: input.disableAutomaticActivityDetection
        ? { disabled: true }
        : {
            disabled: false,
            startOfSpeechSensitivity: 'START_SENSITIVITY_HIGH',
            endOfSpeechSensitivity: 'END_SENSITIVITY_HIGH',
            prefixPaddingMs: 20,
            silenceDurationMs: 200,
          },
    },
    systemInstruction: {
      parts: [{ text: input.systemInstructionText }],
    },
  };

  if (input.tools && input.tools.length > 0) {
    setup.tools = input.tools;
  }

  applyLiveSessionContinuityToSetup(setup, input);

  return { setup };
}
