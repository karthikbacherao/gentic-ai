/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * Unit tests — chat-handler (Phase 1).
 */

import { describe, expect, it } from 'vitest';

import {
  TranscriptionAggregator,
  extractAssistantTranscriptionText,
  parseClientTextMessage,
} from '@/lib/websocket/protocols/chat-handler';

describe('chat-handler (Phase 1)', () => {
  describe('P1-U03: parse inbound text message', () => {
    it('accepts valid text messages', () => {
      const parsed = parseClientTextMessage({
        type: 'text',
        text: 'Hello',
        turnId: 'turn_1',
      });
      expect(parsed).toEqual({ text: 'Hello', turnId: 'turn_1' });
    });

    it('rejects empty or malformed messages', () => {
      expect(parseClientTextMessage({ type: 'text', text: '  ' })).toBeNull();
      expect(parseClientTextMessage({ type: 'audio', text: 'x' })).toBeNull();
      expect(parseClientTextMessage(null)).toBeNull();
    });
  });

  describe('P1-U04: transcription aggregator', () => {
    it('streams deltas and completes turn', () => {
      const agg = new TranscriptionAggregator('assistant_1');
      const d1 = agg.appendChunk('Hello');
      const d2 = agg.appendChunk(' world');
      expect(d1).toEqual({ type: 'text_delta', text: 'Hello', turnId: 'assistant_1' });
      expect(d2).toEqual({ type: 'text_delta', text: ' world', turnId: 'assistant_1' });
      expect(agg.completeTurn()).toEqual({
        type: 'text',
        text: 'Hello world',
        turnId: 'assistant_1',
      });
    });

    it('handles cumulative transcription chunks', () => {
      const agg = new TranscriptionAggregator('assistant_2');
      agg.appendChunk('Hi');
      const delta = agg.appendChunk('Hi there');
      expect(delta).toEqual({ type: 'text_delta', text: ' there', turnId: 'assistant_2' });
    });

    it('suppresses Thoughts/Decisions and completes with Response only', () => {
      const agg = new TranscriptionAggregator('assistant_3');
      expect(
        agg.appendChunk('**Thoughts**\nPlan the greeting.\n\n**Decisions**\nBe brief.\n\n'),
      ).toBeNull();
      expect(agg.appendChunk('**Response**\nHello there!')).toEqual({
        type: 'text_delta',
        text: 'Hello there!',
        turnId: 'assistant_3',
      });
      expect(agg.completeTurn()).toEqual({
        type: 'text',
        text: 'Hello there!',
        turnId: 'assistant_3',
      });
    });
  });

  it('extractAssistantTranscriptionText reads outputAudioTranscription', () => {
    expect(
      extractAssistantTranscriptionText({
        outputAudioTranscription: { text: 'Reply' },
      }),
    ).toBe('Reply');
    expect(
      extractAssistantTranscriptionText({
        output_audio_transcription: { text: 'Reply snake' },
      }),
    ).toBe('Reply snake');
  });
});
