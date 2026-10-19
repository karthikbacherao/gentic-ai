/**
 * Flash Live 3.8 voice-proxy setup — camelCase; no thinkingConfig (unsupported on 3.8).
 */

import { applyLiveSessionContinuityToSetup } from '../../live-api-common-session-continuity';
import type { VoiceProxyWsSetupInput } from '../types';

export function buildFlashLive38VoiceProxySetupMessage(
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
