/**
 * Flash Live 3.1 gemini-connection realtime input — camelCase wire format (matches voice-proxy).
 */

export function buildFlashLive31GeminiConnectionAudioMessage(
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

export function buildFlashLive31GeminiConnectionTextMessage(text: string): Record<string, unknown> {
  return {
    realtimeInput: {
      text,
    },
  };
}

export function buildFlashLive31GeminiConnectionAudioStreamEndMessage(): Record<string, unknown> {
  return {
    realtimeInput: {
      audioStreamEnd: true,
    },
  };
}
