/**
 * Flash Live 3.1 gemini-connection setup — camelCase + thinkingConfig.
 */

import { applyLiveSessionContinuityToSetup } from '../../live-api-common-session-continuity';
import type { GeminiConnectionWsSetupInput } from '../types';

export function buildFlashLive31GeminiConnectionSetupMessage(
  input: GeminiConnectionWsSetupInput,
): { setup: Record<string, unknown> } {
  const setup: Record<string, unknown> = {
    model: input.model,
    generationConfig: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: input.voiceName },
        },
      },
      thinkingConfig: {
        thinkingLevel: 'MINIMAL',
        includeThoughts: false,
      },
    },
    inputAudioTranscription: {},
    outputAudioTranscription: {},
    realtimeInputConfig: {
      automaticActivityDetection: {
        disabled: false,
        startOfSpeechSensitivity: 'START_SENSITIVITY_HIGH',
        endOfSpeechSensitivity: 'END_SENSITIVITY_HIGH',
        prefixPaddingMs: 20,
        silenceDurationMs: 200,
      },
    },
    systemInstruction: input.systemInstruction,
  };

  if (input.tools && input.tools.length > 0) {
    setup.tools = input.tools;
  }

  applyLiveSessionContinuityToSetup(setup, input);

  return { setup };
}
