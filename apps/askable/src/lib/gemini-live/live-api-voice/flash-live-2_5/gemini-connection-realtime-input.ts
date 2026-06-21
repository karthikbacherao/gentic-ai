/**
 * Frozen Flash Live 2.5 gemini-connection realtime input — snake_case wire format.
 */

export function buildFlashLive25GeminiConnectionAudioMessage(
  audioData: string,
  sampleRate: number,
): Record<string, unknown> {
  return {
    realtime_input: {
      media_chunks: [
        {
          mime_type: `audio/pcm;rate=${sampleRate}`,
          data: audioData,
        },
      ],
    },
  };
}

export function buildFlashLive25GeminiConnectionTextMessage(text: string): Record<string, unknown> {
  return {
    realtime_input: {
      text,
    },
  };
}

export function buildFlashLive25GeminiConnectionAudioStreamEndMessage(): Record<string, unknown> {
  return {
    realtime_input: {
      audio_stream_end: true,
    },
  };
}
