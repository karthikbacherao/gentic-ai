/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * TC-I-02 / GAP-09: gemini-connection multi-part audio forwarding.
 */

import { describe, expect, it, vi } from 'vitest';

import { forwardGeminiConnectionModelTurnAudio } from '@/lib/gemini-live/gemini-connection-audio-forward';

describe('forwardGeminiConnectionModelTurnAudio (TC-I-02)', () => {
  it('forwards all audio parts from a multi-part model turn', () => {
    const received: string[] = [];
    const message = {
      serverContent: {
        modelTurn: {
          parts: [
            { inlineData: { data: 'chunk-a' } },
            { text: 'transcript' },
            { inlineData: { data: 'chunk-b' } },
          ],
        },
      },
    };

    const forwarded = forwardGeminiConnectionModelTurnAudio(message, {
      onAudioReceived: (data) => received.push(data),
    });

    expect(forwarded).toEqual(['chunk-a', 'chunk-b']);
    expect(received).toEqual(['chunk-a', 'chunk-b']);
  });

  it('forwards snake_case inline_data parts', () => {
    const received: string[] = [];
    const message = {
      server_content: {
        model_turn: {
          parts: [{ inline_data: { data: 'pcm-snake' } }, { inline_data: { data: 'pcm-snake-2' } }],
        },
      },
    };

    forwardGeminiConnectionModelTurnAudio(message, {
      onAudioReceived: (data) => received.push(data),
    });

    expect(received).toEqual(['pcm-snake', 'pcm-snake-2']);
  });

  it('does not forward audio when message contains toolCall', () => {
    const onAudioReceived = vi.fn();
    forwardGeminiConnectionModelTurnAudio(
      {
        toolCall: { functionCalls: [{ id: '1', name: 'send_collected_data' }] },
        serverContent: {
          modelTurn: { parts: [{ inlineData: { data: 'ignored' } }] },
        },
      },
      { onAudioReceived },
    );

    expect(onAudioReceived).not.toHaveBeenCalled();
  });

  it('does not forward audio while toolInFlight is true', () => {
    const onAudioReceived = vi.fn();
    forwardGeminiConnectionModelTurnAudio(
      {
        serverContent: {
          modelTurn: { parts: [{ inlineData: { data: 'ignored' } }] },
        },
      },
      { onAudioReceived },
      true,
    );

    expect(onAudioReceived).not.toHaveBeenCalled();
  });
});
