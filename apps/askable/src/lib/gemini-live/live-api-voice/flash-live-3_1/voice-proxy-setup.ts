/**
 * Flash Live 3.1 voice-proxy setup — thinkingConfig + Live API camelCase.
 */

import { applyLiveSessionContinuityToSetup } from '../../live-api-common-session-continuity';
import type { VoiceProxyWsSetupInput } from '../types';

export function buildFlashLive31VoiceProxySetupMessage(
  input: VoiceProxyWsSetupInput,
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
      automaticActivityDetection: input.automaticActivityDetection,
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
