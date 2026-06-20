/**
 * Frozen Flash Live 2.5 gemini-connection setup (mixed snake_case — production Exotel path).
 */

import type { GeminiConnectionWsSetupInput } from '../types';

export function buildFlashLive25GeminiConnectionSetupMessage(
  input: GeminiConnectionWsSetupInput,
): { setup: Record<string, unknown> } {
  const setup: Record<string, unknown> = {
    model: input.model,
    generation_config: {
      response_modalities: ['AUDIO'],
      speech_config: {
        voice_config: {
          prebuilt_voice_config: { voice_name: input.voiceName },
        },
      },
    },
    input_audio_transcription: {},
    output_audio_transcription: {},
    realtimeInputConfig: {
      automaticActivityDetection: {
        disabled: false,
        startOfSpeechSensitivity: 'START_SENSITIVITY_HIGH',
        endOfSpeechSensitivity: 'END_SENSITIVITY_HIGH',
        prefixPaddingMs: 20,
        silenceDurationMs: 200,
      },
    },
    system_instruction: input.systemInstruction,
  };

  if (input.tools && input.tools.length > 0) {
    setup.tools = input.tools;
  }

  return { setup };
}
