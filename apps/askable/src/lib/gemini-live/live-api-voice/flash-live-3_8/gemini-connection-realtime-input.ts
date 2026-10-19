/**
 * Flash Live 3.8 gemini-connection realtime input — camelCase wire format (same as 3.1).
 */

export function buildFlashLive38GeminiConnectionAudioMessage(
  audioData: string,
  sampleRate: number,
): Record<string, unknown> {
  return {
    realtimeInput: {
      audio: {
        data: audioData,
        mimeType: `audio/pcm;rate=${sampleRate}`,
      },
    },
  };
}

export function buildFlashLive38GeminiConnectionTextMessage(text: string): Record<string, unknown> {
  return {
    realtimeInput: {
      text,
    },
  };
}

export function buildFlashLive38GeminiConnectionAudioStreamEndMessage(): Record<string, unknown> {
  return {
    realtimeInput: {
      audioStreamEnd: true,
    },
  };
}
