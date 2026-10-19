/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module askable/gemini-live/live-api-multimodal/types
 */

export type LiveApiMultimodalProtocolProfile = 'flash-live-3_1' | 'flash-live-3_8';

export type MultimodalWsSetupInput = {
  model: string;
  voiceName: string;
  systemInstructionText: string;
  tools?: Array<{ functionDeclarations: unknown[] }>;
  /** When true, disable Gemini automatic activity detection (text-primary sessions). */
  disableAutomaticActivityDetection?: boolean;
  enableSessionResumption?: boolean;
  resumptionHandle?: string;
  enableContextWindowCompression?: boolean;
};

export type MultimodalGreetingInput = {
  text?: string;
};
