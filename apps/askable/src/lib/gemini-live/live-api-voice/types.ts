/**
 * @module askable/gemini-live/live-api-voice/types
 * Live API voice protocol profiles (Flash Live 2.5 vs 3.1).
 */

export type LiveApiVoiceProtocolProfile = 'flash-live-2_5' | 'flash-live-3_1';

export type AutomaticActivityDetectionConfig = {
  disabled: boolean;
  startOfSpeechSensitivity?: string;
  endOfSpeechSensitivity?: string;
  prefixPaddingMs?: number;
  silenceDurationMs?: number;
};

/** Inputs shared by voice-proxy setup builders (both profiles). */
export type VoiceProxyWsSetupInput = {
  model: string;
  voiceName: string;
  systemInstructionText: string;
  tools?: Array<{ functionDeclarations: unknown[] }>;
  automaticActivityDetection: AutomaticActivityDetectionConfig;
};

export type GeminiConnectionWsSetupInput = {
  model: string;
  voiceName: string;
  systemInstruction: { parts: Array<{ text: string }> };
  tools?: Array<{ functionDeclarations: unknown[] }>;
};
