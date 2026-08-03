/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * Unit tests for live-audio Live protocol helpers (TC-U-03–TC-U-12, GAP-10).
 */

import { describe, expect, it, vi } from 'vitest';

import {
  buildLiveAudioConnectConfig,
  collectInlineAudioDataFromParts,
  collectTextFromParts,
  executeWithVoiceToolTimeout,
  getModelTurnParts,
  getModelTurnPartsFromWsMessage,
  getServerContentFlags,
  handleLiveAudioFunctionCalls,
  messageHasToolCall,
  LIVE_AUDIO_GREETING_TEXT,
  LIVE_AUDIO_TOOL_TIMEOUT_MS,
  sendLiveTextInput,
  shouldPlayModelTurnAudio,
  SUBMIT_USER_EMAIL_TOOL_HOLD_HINT,
  submitUserEmailToWaitlist,
} from '@/lib/gemini-live/live-audio';

describe('live-audio utilities (Sprint 2)', () => {
  describe('TC-U-03: multi-part audio extraction', () => {
    it('collects inline audio from all parts, not just parts[0]', () => {
      const parts = [
        { inlineData: { data: 'audio-chunk-1' } },
        { text: 'transcript fragment' },
        { inlineData: { data: 'audio-chunk-2' } },
      ];

      expect(collectInlineAudioDataFromParts(parts)).toEqual([
        'audio-chunk-1',
        'audio-chunk-2',
      ]);
    });

    it('getModelTurnParts reads modelTurn.parts from server message', () => {
      const message = {
        serverContent: {
          modelTurn: {
            parts: [{ text: 'hello' }, { inlineData: { data: 'pcm' } }],
          },
        },
      };

      expect(getModelTurnParts(message)).toHaveLength(2);
    });
  });

  describe('TC-U-04: multi-part text extraction', () => {
    it('concatenates text from all parts in order', () => {
      const parts = [
        { text: 'Hello ' },
        { inlineData: { data: 'ignored-for-text' } },
        { text: 'world' },
      ];

      expect(collectTextFromParts(parts)).toBe('Hello world');
    });

    it('skips Gemini thought parts', () => {
      expect(
        collectTextFromParts([
          { thought: true, text: 'internal plan' },
          { text: 'Hello' },
        ]),
      ).toBe('Hello');
    });
  });

  describe('TC-U-05: interrupt flags', () => {
    it('detects interrupted server content', () => {
      expect(
        getServerContentFlags({ serverContent: { interrupted: true } }).interrupted,
      ).toBe(true);
      expect(getServerContentFlags({ serverContent: {} }).interrupted).toBe(false);
    });
  });

  describe('TC-U-06: live text via sendRealtimeInput', () => {
    it('sendLiveTextInput uses sendRealtimeInput with text field', async () => {
      const sendRealtimeInput = vi.fn().mockResolvedValue(undefined);
      await sendLiveTextInput({ sendRealtimeInput }, LIVE_AUDIO_GREETING_TEXT);

      expect(sendRealtimeInput).toHaveBeenCalledWith({
        text: LIVE_AUDIO_GREETING_TEXT,
      });
    });

    it('skips empty text', async () => {
      const sendRealtimeInput = vi.fn();
      await sendLiveTextInput({ sendRealtimeInput }, '   ');
      expect(sendRealtimeInput).not.toHaveBeenCalled();
    });
  });

  describe('TC-U-07: connect config thinkingLevel', () => {
    it('sets thinkingLevel minimal and omits thinkingBudget', () => {
      const cfg = buildLiveAudioConnectConfig({ voiceName: 'Orus', includeTools: true });

      expect(cfg.thinkingConfig).toEqual({ thinkingLevel: 'MINIMAL', includeThoughts: false });
      expect(cfg).not.toHaveProperty('thinkingBudget');
      expect(cfg.realtimeInputConfig).toBeDefined();
    });

    it('includes systemInstruction when provided', () => {
      const cfg = buildLiveAudioConnectConfig({
        voiceName: 'Aoede',
        systemInstructionText: 'You are a helpful agent.',
      });

      expect(cfg.systemInstruction).toEqual({
        parts: [{ text: 'You are a helpful agent.' }],
      });
    });
  });

  describe('TC-U-08: submit_user_email tool round-trip', () => {
    it('handles waitlist submission and sends batched toolResponse', async () => {
      const sendToolResponse = vi.fn().mockResolvedValue(undefined);
      const displayStates: string[] = [];
      const submitEmail = vi.fn().mockResolvedValue({
        success: true,
        message: 'Added!',
        id: 'wl_1',
      });

      await handleLiveAudioFunctionCalls({
        functionCalls: [{ id: 'fc-1', name: 'submit_user_email', args: { email: 'a@b.com' } }],
        submitEmail,
        onDisplayStateChange: (s) => displayStates.push(s),
        sendToolResponse,
      });

      expect(displayStates[0]).toBe('Handling your request...');
      expect(displayStates).toContain('Submitting email address...');
      expect(submitEmail).toHaveBeenCalledWith('a@b.com');
      expect(sendToolResponse).toHaveBeenCalledWith({
        functionResponses: [
          {
            id: 'fc-1',
            name: 'submit_user_email',
            response: { success: true, message: 'Added!', id: 'wl_1' },
          },
        ],
      });
    });
  });

  describe('TC-U-09: tool handler timeout', () => {
    it('executeWithVoiceToolTimeout returns timeout error', async () => {
      const result = await executeWithVoiceToolTimeout(
        () => new Promise<string>((resolve) => setTimeout(() => resolve('slow'), 50)),
        5,
      );
      expect(result).toEqual({ success: false, error: 'timeout' });
    });

    it('submitUserEmailToWaitlist maps timeout to error response', async () => {
      const fetchFn = vi.fn(
        () =>
          new Promise<Response>((resolve) => {
            setTimeout(
              () =>
                resolve(
                  new Response(JSON.stringify({ message: 'ok' }), {
                    status: 200,
                    headers: { 'Content-Type': 'application/json' },
                  }),
                ),
              50,
            );
          }),
      );

      const result = await submitUserEmailToWaitlist('slow@example.com', {
        fetchFn: fetchFn as typeof fetch,
        timeoutMs: 5,
      });

      expect(result).toEqual({ success: false, error: 'timeout' });
    });
  });

  describe('TC-U-10: tool-first audio gating', () => {
    it('messageHasToolCall detects toolCall messages', () => {
      expect(messageHasToolCall({ toolCall: { functionCalls: [{ name: 'x' }] } })).toBe(true);
      expect(messageHasToolCall({ serverContent: { modelTurn: { parts: [] } } })).toBe(false);
    });

    it('shouldPlayModelTurnAudio is false when tool in flight or message has toolCall', () => {
      expect(shouldPlayModelTurnAudio(false, true)).toBe(false);
      expect(shouldPlayModelTurnAudio(true, false)).toBe(false);
      expect(shouldPlayModelTurnAudio(false, false)).toBe(true);
    });

    it('getModelTurnPartsFromWsMessage reads snake_case multi-part turns', () => {
      const parts = getModelTurnPartsFromWsMessage({
        server_content: {
          model_turn: {
            parts: [
              { inline_data: { data: 'pcm-1' } },
              { text: 'hi' },
              { inlineData: { data: 'pcm-2' } },
            ],
          },
        },
      });
      expect(collectInlineAudioDataFromParts(parts)).toEqual(['pcm-1', 'pcm-2']);
    });
  });

  describe('TC-U-11: display state before await', () => {
    it('sets Handling your request before submitEmail resolves', async () => {
      let resolveSubmit!: (value: { success: true }) => void;
      const submitEmail = vi.fn(
        () =>
          new Promise<{ success: true }>((resolve) => {
            resolveSubmit = resolve;
          }),
      );
      const displayStates: string[] = [];
      const sendToolResponse = vi.fn().mockResolvedValue(undefined);

      const pending = handleLiveAudioFunctionCalls({
        functionCalls: [{ id: 'fc-2', name: 'submit_user_email', args: { email: 'x@y.com' } }],
        submitEmail,
        onDisplayStateChange: (s) => displayStates.push(s),
        sendToolResponse,
      });

      await Promise.resolve();
      expect(displayStates).toEqual(['Handling your request...', 'Submitting email address...']);
      expect(submitEmail).toHaveBeenCalled();
      expect(sendToolResponse).not.toHaveBeenCalled();

      resolveSubmit({ success: true });
      await pending;
      expect(sendToolResponse).toHaveBeenCalled();
    });
  });

  describe('TC-U-12: tool declaration hold phrase', () => {
    it('submit_user_email description includes spoken hold instruction', () => {
      const cfg = buildLiveAudioConnectConfig({ voiceName: 'Orus', includeTools: true });
      const tools = cfg.tools as Array<{ functionDeclarations: Array<{ description: string }> }>;
      const description = tools[0].functionDeclarations[0].description;
      expect(description).toContain(SUBMIT_USER_EMAIL_TOOL_HOLD_HINT);
    });
  });

  describe('GAP-10: tool blocking timeout contract', () => {
    it('LIVE_AUDIO_TOOL_TIMEOUT_MS stays within voice UX recommendation (8–15s)', () => {
      expect(LIVE_AUDIO_TOOL_TIMEOUT_MS).toBeGreaterThanOrEqual(8000);
      expect(LIVE_AUDIO_TOOL_TIMEOUT_MS).toBeLessThanOrEqual(15000);
    });

    it('slow waitlist handler resolves with timeout error before hanging', async () => {
      const fetchFn = vi.fn(
        () =>
          new Promise<Response>(() => {
            /* never resolves */
          }),
      );

      const started = Date.now();
      const result = await submitUserEmailToWaitlist('slow@example.com', {
        fetchFn: fetchFn as typeof fetch,
        timeoutMs: 20,
      });
      const elapsed = Date.now() - started;

      expect(result).toEqual({ success: false, error: 'timeout' });
      expect(elapsed).toBeLessThan(200);
    });
  });
});
