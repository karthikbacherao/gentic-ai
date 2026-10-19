/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module askable/gemini-live/live-audio
 *
 * Shared Gemini Live audio protocol helpers: multi-part turn parsing,
 * connect config (thinkingLevel minimal), and 3.1-compatible text input.
 */

import {
  EndSensitivity,
  Modality,
  StartSensitivity,
  Type,
} from '@google/genai';
import { reportLeadFormConversion } from '@/lib/utils/analytics';

/** Greeting nudge for demo / homepage live audio (sent via sendRealtimeInput). */
export const LIVE_AUDIO_GREETING_TEXT =
  "You're now connected with the user. Start by introducing yourself.";

/** Shorter greeting nudge for embedded widgets (system prompt from server/token). */
export const LIVE_AUDIO_WIDGET_GREETING_TEXT =
  'The user has just started a new conversation. Greet them briefly and naturally.';

/** Max wait for voice tool handlers (Gemini 3.1 blocking semantics). */
export const LIVE_AUDIO_TOOL_TIMEOUT_MS = 10_000;

/** System-prompt block: agent must speak a hold phrase before every tool call. */
export const TOOL_CALL_VOICE_UX_INSTRUCTION = `[TOOL_CALL_VOICE_UX]
Before you invoke any tool, you MUST speak to the user and tell them you are handling their request and that it may take a few seconds. Use a brief, natural phrase in the configured response language — for example: "One moment — I'm taking care of that for you; it may take a few seconds." Do not call the tool until you have finished speaking this hold phrase.

After the tool completes, confirm the outcome briefly in speech. Do not assume the tool succeeded without checking the tool response.`;

/** Suffix appended to tool declarations (e.g. submit_user_email). */
export const SUBMIT_USER_EMAIL_TOOL_HOLD_HINT =
  'IMPORTANT: Before calling this function, speak a brief hold phrase telling the user you are saving their email and it may take a few seconds.';

export function appendToolCallVoiceUxHint(description: string): string {
  return `${description.trim()} ${SUBMIT_USER_EMAIL_TOOL_HOLD_HINT}`;
}

export type LiveAudioDisplayState =
  | 'Connecting...'
  | 'Listening'
  | 'Speaking'
  | 'Handling your request...'
  | 'Submitting email address...'
  | 'Done'
  | 'Click mic to start';

export type WaitlistSubmitResult =
  | { success: true; message?: string; id?: string }
  | { success: false; error: string };

export type LiveAudioFunctionCall = {
  id: string;
  name: string;
  args?: Record<string, unknown>;
};

export type ModelTurnPart = {
  text?: string;
  /** Gemini thought summary — must not be shown in customer-facing chat. */
  thought?: boolean;
  inlineData?: { data?: string; mimeType?: string };
};

export function getModelTurnParts(message: {
  serverContent?: { modelTurn?: { parts?: ModelTurnPart[] } };
}): ModelTurnPart[] {
  return message.serverContent?.modelTurn?.parts ?? [];
}

/** Parse model turn parts from raw Gemini WS JSON (camelCase or snake_case). */
export function getModelTurnPartsFromWsMessage(message: Record<string, unknown>): ModelTurnPart[] {
  const serverContent = (message.serverContent ?? message.server_content) as
    | { modelTurn?: { parts?: ModelTurnPart[] }; model_turn?: { parts?: ModelTurnPart[] } }
    | undefined;
  const modelTurn = serverContent?.modelTurn ?? serverContent?.model_turn;
  return modelTurn?.parts ?? [];
}

export function messageHasToolCall(message: {
  toolCall?: { functionCalls?: unknown[] };
  tool_call?: { function_calls?: unknown[] };
}): boolean {
  const toolCall = message.toolCall ?? message.tool_call;
  const calls =
    (toolCall as { functionCalls?: unknown[] } | undefined)?.functionCalls ??
    (toolCall as { function_calls?: unknown[] } | undefined)?.function_calls;
  return Array.isArray(calls) && calls.length > 0;
}

/** Skip model-turn audio playback while a blocking tool round-trip is in flight. */
export function shouldPlayModelTurnAudio(toolInFlight: boolean, hasToolCallInMessage: boolean): boolean {
  return !toolInFlight && !hasToolCallInMessage;
}

/** Collect all PCM audio payloads from a multi-part model turn (Gemini 3.1+). */
export function collectInlineAudioDataFromParts(parts: ModelTurnPart[]): string[] {
  return parts
    .map((part) => {
      const camel = part.inlineData?.data;
      const snake = (part as { inline_data?: { data?: string } }).inline_data?.data;
      return camel ?? snake;
    })
    .filter((data): data is string => typeof data === 'string' && data.length > 0);
}

/** Concatenate non-thought text segments from all parts in order. */
export function collectTextFromParts(parts: ModelTurnPart[]): string {
  return parts
    .filter((part) => part.thought !== true)
    .map((part) => part.text)
    .filter((text): text is string => typeof text === 'string' && text.length > 0)
    .join('');
}

export function getServerContentFlags(message: {
  serverContent?: { interrupted?: boolean; turnComplete?: boolean };
}) {
  return {
    interrupted: !!message.serverContent?.interrupted,
    turnComplete: !!message.serverContent?.turnComplete,
  };
}

export type BuildLiveAudioConnectConfigInput = {
  voiceName: string;
  /** Include waitlist tool declarations (demo agent). */
  includeTools?: boolean;
  /** Optional system instruction text applied at connect. */
  systemInstructionText?: string;
  /**
   * When true, omit thinkingConfig (required for Gemini 3.8 Live).
   * Default false keeps 3.1 `thinkingLevel: MINIMAL`.
   */
  omitThinkingConfig?: boolean;
  /**
   * When true, apply 3.8 tool behavior defaults (BLOCKING for critical tools).
   */
  applyFlashLive38ToolBehaviors?: boolean;
};

/**
 * Shared Live connect config for live-audio hooks.
 * 3.1: thinkingLevel minimal. 3.8: omit thinkingConfig (`omitThinkingConfig: true`).
 */
export function buildLiveAudioConnectConfig(
  input: BuildLiveAudioConnectConfigInput,
): Record<string, unknown> {
  const cfg: Record<string, unknown> = {
    responseModalities: [Modality.AUDIO],
    speechConfig: {
      voiceConfig: { prebuiltVoiceConfig: { voiceName: input.voiceName } },
    },
    inputAudioTranscription: {},
    outputAudioTranscription: {},
    realtimeInputConfig: {
      automaticActivityDetection: {
        startOfSpeechSensitivity: StartSensitivity.START_SENSITIVITY_LOW,
        endOfSpeechSensitivity: EndSensitivity.END_SENSITIVITY_HIGH,
        silenceDurationMs: 200,
      },
    },
  };

  if (!input.omitThinkingConfig) {
    cfg.thinkingConfig = {
      thinkingLevel: 'MINIMAL',
      includeThoughts: false,
    };
  }

  if (input.systemInstructionText?.trim()) {
    cfg.systemInstruction = {
      parts: [{ text: input.systemInstructionText.trim() }],
    };
  }

  if (input.includeTools) {
    const tools: Array<{ functionDeclarations: unknown[] }> = [
      {
        functionDeclarations: [
          {
            name: 'submit_user_email',
            description: appendToolCallVoiceUxHint(
              'Submit user email to the waitlist for early access to Askable',
            ),
            parameters: {
              type: Type.OBJECT,
              properties: {
                email: {
                  type: Type.STRING,
                  description: 'User email address to add to waitlist',
                },
              },
              required: ['email'],
            },
          },
        ],
      },
    ];
    if (input.applyFlashLive38ToolBehaviors) {
      // Lazy import avoided: callers that need 3.8 behaviors pass the flag and
      // we apply BLOCKING inline for the known critical tool.
      const decls = tools[0].functionDeclarations as Array<Record<string, unknown>>;
      for (const decl of decls) {
        if (decl.name === 'submit_user_email') {
          decl.behavior = 'BLOCKING';
        } else if (!decl.behavior) {
          decl.behavior = 'NON_BLOCKING';
        }
      }
    }
    cfg.tools = tools;
  }

  return cfg;
}

/** Race an async operation against a voice-tool timeout. */
export async function executeWithVoiceToolTimeout<T>(
  operation: () => Promise<T>,
  timeoutMs: number = LIVE_AUDIO_TOOL_TIMEOUT_MS,
): Promise<T | { success: false; error: 'timeout' }> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  try {
    const timeoutPromise = new Promise<{ success: false; error: 'timeout' }>((resolve) => {
      timeoutId = setTimeout(() => resolve({ success: false, error: 'timeout' }), timeoutMs);
    });
    return await Promise.race([operation(), timeoutPromise]);
  } finally {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
    }
  }
}

/** POST /api/waitlist with voice-tool timeout (demo live-audio path). */
export async function submitUserEmailToWaitlist(
  email: string,
  options?: { timeoutMs?: number; fetchFn?: typeof fetch },
): Promise<WaitlistSubmitResult> {
  const fetchFn = options?.fetchFn ?? fetch;
  const timeoutMs = options?.timeoutMs ?? LIVE_AUDIO_TOOL_TIMEOUT_MS;

  const result = await executeWithVoiceToolTimeout(async () => {
    const response = await fetchFn('/api/waitlist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    const data = (await response.json()) as { message?: string; id?: string; error?: string };
    if (response.ok) {
      reportLeadFormConversion();
      return {
        success: true as const,
        message: data.message || 'Successfully joined the waitlist!',
        id: data.id,
      };
    }
    return { success: false as const, error: data.error || 'Failed to join waitlist' };
  }, timeoutMs);

  if ('success' in result && result.success === false && result.error === 'timeout') {
    return { success: false, error: 'timeout' };
  }
  if ('success' in result && typeof result.success === 'boolean') {
    return result;
  }
  return { success: false, error: 'Network error. Please try again.' };
}

export type LiveAudioToolHandlerResult = {
  name: string;
  email?: string;
  result: WaitlistSubmitResult;
};

/**
 * Handle live-audio demo tool calls with blocking UX (3.1-ready).
 * Sets display state before awaiting handlers; always sends toolResponse.
 */
export async function handleLiveAudioFunctionCalls(input: {
  functionCalls: LiveAudioFunctionCall[];
  submitEmail: (email: string) => Promise<WaitlistSubmitResult>;
  onDisplayStateChange?: (state: LiveAudioDisplayState) => void;
  sendToolResponse: (payload: {
    functionResponses: Array<{ id: string; name: string; response: unknown }>;
  }) => void | Promise<void>;
  isSessionOpen?: () => boolean;
  toolInFlightRef?: { current: boolean };
}): Promise<LiveAudioToolHandlerResult[]> {
  const {
    functionCalls,
    submitEmail,
    onDisplayStateChange,
    sendToolResponse,
    isSessionOpen,
    toolInFlightRef,
  } = input;

  if (functionCalls.length === 0) {
    return [];
  }

  if (toolInFlightRef) {
    toolInFlightRef.current = true;
  }
  onDisplayStateChange?.('Handling your request...');

  const handlerResults: LiveAudioToolHandlerResult[] = [];
  const responses: Array<{ id: string; name: string; response: unknown }> = [];

  try {
    for (const fc of functionCalls) {
      if (fc.name === 'submit_user_email') {
        const email = typeof fc.args?.email === 'string' ? fc.args.email.trim() : '';
        onDisplayStateChange?.('Submitting email address...');
        if (!email) {
          const missing = { success: false as const, error: 'No email address provided' };
          responses.push({ id: fc.id, name: fc.name, response: missing });
          continue;
        }
        const result = await submitEmail(email);
        handlerResults.push({ name: fc.name, email, result });
        responses.push({ id: fc.id, name: fc.name, response: result });
      } else {
        responses.push({
          id: fc.id,
          name: fc.name,
          response: { success: false, error: `Unsupported tool: ${fc.name}` },
        });
      }
    }

    if (responses.length > 0 && (isSessionOpen?.() ?? true)) {
      await sendToolResponse({ functionResponses: responses });
    }
    onDisplayStateChange?.('Done');
    return handlerResults;
  } catch {
    const errorResponses = functionCalls.map((fc) => ({
      id: fc.id,
      name: fc.name,
      response: { success: false, error: 'Failed to process due to a technical error' },
    }));
    if (isSessionOpen?.() ?? true) {
      await sendToolResponse({ functionResponses: errorResponses });
    }
    return handlerResults;
  } finally {
    if (toolInFlightRef) {
      toolInFlightRef.current = false;
    }
  }
}

export { sendLiveTextInput } from './live-api-common';
