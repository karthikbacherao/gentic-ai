/**
 * Frozen Flash Live 2.5 voice-proxy setup (camelCase — matches production voice-proxy.js).
 * Do not change behavior when fixing 3.1 — edit flash-live-3_1 instead.
 */

import type { VoiceProxyWsSetupInput } from '../types';

export function buildFlashLive25VoiceProxySetupMessage(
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

  return { setup };
}
