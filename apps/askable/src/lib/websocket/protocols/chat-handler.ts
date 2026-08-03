/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module askable/websocket/protocols/chat-handler
 *
 * Client text message parsing and assistant transcription streaming for multimodal sessions.
 */

import {
  extractVisibleAssistantResponse,
  isLikelyThinkingMonologue,
} from '@/lib/chat/extract-visible-response';

export type ClientTextInboundMessage = {
  type: 'text';
  text: string;
  turnId?: string;
};

export type ClientTextDeltaOutboundMessage = {
  type: 'text_delta';
  text: string;
  turnId: string;
  channelType?: 'chat' | 'voice' | 'api';
  traceCorrelationId?: string;
  inputModality?: string;
};

export type ClientTextCompleteOutboundMessage = {
  type: 'text';
  text: string;
  turnId: string;
  channelType?: 'chat' | 'voice' | 'api';
  traceCorrelationId?: string;
  inputModality?: string;
};

export type ClientTextOutboundMessage =
  | ClientTextDeltaOutboundMessage
  | ClientTextCompleteOutboundMessage;

let turnCounter = 0;

export function createTurnId(prefix = 'turn'): string {
  turnCounter += 1;
  return `${prefix}_${Date.now()}_${turnCounter}`;
}

export function parseClientTextMessage(
  message: unknown,
): { text: string; turnId: string } | null {
  if (!message || typeof message !== 'object') {
    return null;
  }
  const record = message as Record<string, unknown>;
  if (record.type !== 'text') {
    return null;
  }
  const text = typeof record.text === 'string' ? record.text.trim() : '';
  if (!text) {
    return null;
  }
  const turnId =
    typeof record.turnId === 'string' && record.turnId.trim()
      ? record.turnId.trim()
      : createTurnId('user');
  return { text, turnId };
}

type ServerContentLike = Record<string, unknown>;

/** Extract assistant output transcription text from Gemini serverContent (camelCase + snake_case). */
export function extractAssistantTranscriptionText(
  serverContent: ServerContentLike | null | undefined,
): string | null {
  if (!serverContent) {
    return null;
  }
  const output =
    (serverContent.outputAudioTranscription as { text?: string } | undefined) ??
    (serverContent.output_audio_transcription as { text?: string } | undefined) ??
    (serverContent.outputTranscription as { text?: string } | undefined) ??
    (serverContent.output_transcription as { text?: string } | undefined);
  const text = output?.text;
  if (typeof text !== 'string' || !text.trim()) {
    return null;
  }
  return text;
}

/**
 * Aggregates streaming assistant transcription chunks into delta + complete outbound messages.
 */
export class TranscriptionAggregator {
  private buffer = '';
  private lastSentVisibleLength = 0;

  constructor(private readonly turnId: string) {}

  getTurnId(): string {
    return this.turnId;
  }

  /** Append a transcription chunk; returns a delta message when new visible text is available. */
  appendChunk(chunkText: string): ClientTextDeltaOutboundMessage | null {
    const chunk = typeof chunkText === 'string' ? chunkText : '';
    if (!chunk) {
      return null;
    }

    if (this.buffer && chunk.startsWith(this.buffer)) {
      this.buffer = chunk;
    } else if (this.buffer && this.buffer.endsWith(chunk)) {
      return null;
    } else {
      this.buffer += chunk;
    }

    // Suppress mid-turn thought/decision monologues; finalize with sanitized text on completeTurn.
    if (isLikelyThinkingMonologue(this.buffer)) {
      return null;
    }

    const visible = extractVisibleAssistantResponse(this.buffer) || this.buffer.trim();
    if (!visible || visible.length <= this.lastSentVisibleLength) {
      return null;
    }
    const delta = visible.slice(this.lastSentVisibleLength);
    this.lastSentVisibleLength = visible.length;
    if (!delta) {
      return null;
    }
    return { type: 'text_delta', text: delta, turnId: this.turnId };
  }

  /** Finalize the turn and return the complete visible text message. */
  completeTurn(): ClientTextCompleteOutboundMessage | null {
    const visible = extractVisibleAssistantResponse(this.buffer);
    if (!visible) {
      return null;
    }
    return { type: 'text', text: visible, turnId: this.turnId };
  }

  reset(): void {
    this.buffer = '';
    this.lastSentVisibleLength = 0;
  }
}
