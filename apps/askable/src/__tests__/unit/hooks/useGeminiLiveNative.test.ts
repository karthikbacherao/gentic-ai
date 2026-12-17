/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * Hook-level tests for useGeminiLiveNative (TC-U-03–U-06, TC-U-10; GAP-01).
 */

import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const liveMocks = vi.hoisted(() => {
  let onmessageHandler: ((message: unknown) => Promise<void>) | undefined;
  const session = {
    sendRealtimeInput: vi.fn().mockResolvedValue(undefined),
    sendToolResponse: vi.fn().mockResolvedValue(undefined),
    close: vi.fn().mockResolvedValue(undefined),
  };

  return {
    session,
    getOnmessage: () => onmessageHandler,
    connect: vi.fn(async ({ callbacks }: { callbacks: { onopen?: () => void; onmessage?: (m: unknown) => Promise<void> } }) => {
      onmessageHandler = callbacks.onmessage;
      callbacks.onopen?.();
      return session;
    }),
  };
});

vi.mock('@google/genai', () => ({
  GoogleGenAI: class MockGoogleGenAI {
    live = { connect: liveMocks.connect };
  },
  Modality: { AUDIO: 'AUDIO' },
  Type: { OBJECT: 'OBJECT', STRING: 'STRING' },
  StartSensitivity: { START_SENSITIVITY_LOW: 'START_SENSITIVITY_LOW' },
  EndSensitivity: { END_SENSITIVITY_HIGH: 'END_SENSITIVITY_HIGH' },
}));

vi.mock('@/lib/conversation-tracker', () => ({
  useConversationTracker: () => ({
    trackUserInput: vi.fn(),
    trackAgentResponse: vi.fn(),
    endConversation: vi.fn().mockResolvedValue(undefined),
    getTranscript: () => [],
  }),
  generateSessionId: () => 'test-session-id',
  getVisitorInfo: () => ({ userAgent: 'vitest' }),
}));

const handleLiveAudioFunctionCallsMock = vi.fn();

vi.mock('@/lib/gemini-live/live-audio', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/gemini-live/live-audio')>();
  return {
    ...actual,
    handleLiveAudioFunctionCalls: (...args: unknown[]) => handleLiveAudioFunctionCallsMock(...args),
  };
});

import { useGeminiLiveNative } from '@/lib/hooks/useGeminiLiveNative';
import { LIVE_AUDIO_GREETING_TEXT } from '@/lib/gemini-live/live-audio';

function pcmBase64(samples = 4): string {
  const buf = new Int16Array(samples);
  buf.fill(1000);
  return btoa(String.fromCharCode(...new Uint8Array(buf.buffer)));
}

describe('useGeminiLiveNative (TC-U-03–U-06, TC-U-10)', () => {
  const mockStop = vi.fn();
  const mockStart = vi.fn();
  let createBufferSourceCallCount = 0;

  beforeEach(() => {
    vi.clearAllMocks();
    createBufferSourceCallCount = 0;
    // T12: the browser never reads a long-lived key from NEXT_PUBLIC_*; tokens come from the host or the server route.
    delete process.env.NEXT_PUBLIC_GOOGLE_GENERATIVE_AI_API_KEY;
    handleLiveAudioFunctionCallsMock.mockResolvedValue([]);

    class MockAudioContext {
      currentTime = 0;
      state: AudioContextState = 'running';
      destination = {};
      resume = vi.fn().mockResolvedValue(undefined);
      createGain() {
        return { connect: vi.fn() };
      }
      createBuffer(_channels: number, length: number, _rate: number) {
        return {
          duration: length / 24000,
          getChannelData: () => new Float32Array(length),
        };
      }
      createBufferSource() {
        createBufferSourceCallCount += 1;
        return {
          buffer: null,
          connect: vi.fn(),
          start: mockStart,
          stop: mockStop,
          addEventListener: vi.fn(),
        };
      }
    }

    vi.stubGlobal('AudioContext', MockAudioContext as unknown as typeof AudioContext);
    vi.stubGlobal('webkitAudioContext', MockAudioContext as unknown as typeof AudioContext);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  async function connectOpenHook() {
    const hook = renderHook(() =>
      useGeminiLiveNative({
        enableConversationTracking: false,
        apiKey: 'test-api-key',
      }),
    );
    await act(async () => {
      await hook.result.current.connect();
    });
    await waitFor(() => expect(hook.result.current.status).toBe('open'));
    return hook;
  }

  describe('T12: ephemeral token sourcing', () => {
    it('fetches a token from /api/gemini/live-token when no apiKey is provided', async () => {
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ token: 'auth_tokens/minted', expiresIn: 300 }),
      });
      vi.stubGlobal('fetch', fetchMock);

      const hook = renderHook(() => useGeminiLiveNative({ enableConversationTracking: false }));
      await act(async () => {
        await hook.result.current.connect();
      });

      expect(fetchMock).toHaveBeenCalledWith(
        '/api/gemini/live-token',
        expect.objectContaining({ method: 'POST' }),
      );
      await waitFor(() => expect(hook.result.current.status).toBe('open'));
    });

    it('does not call the token route when the host provides an apiKey', async () => {
      const fetchMock = vi.fn();
      vi.stubGlobal('fetch', fetchMock);
      await connectOpenHook();
      expect(fetchMock).not.toHaveBeenCalledWith('/api/gemini/live-token', expect.anything());
    });
  });

  describe('TC-U-03: multi-part audio playback', () => {
    it('plays audio from all inlineData parts in one server message', async () => {
      await connectOpenHook();
      const onmessage = liveMocks.getOnmessage();
      expect(onmessage).toBeDefined();

      await act(async () => {
        await onmessage!({
          serverContent: {
            modelTurn: {
              parts: [
                { inlineData: { data: pcmBase64(8) } },
                { text: 'partial' },
                { inlineData: { data: pcmBase64(16) } },
              ],
            },
          },
        });
      });

      expect(createBufferSourceCallCount).toBe(2);
      expect(mockStart).toHaveBeenCalledTimes(2);
    });
  });

  describe('TC-U-04: multi-part text accumulation', () => {
    it('concatenates text parts into responseText', async () => {
      const hook = await connectOpenHook();
      const onmessage = liveMocks.getOnmessage();

      await act(async () => {
        await onmessage!({
          serverContent: {
            modelTurn: {
              parts: [{ text: 'Hello ' }, { text: 'world' }],
            },
          },
        });
      });

      expect(hook.result.current.responseText).toContain('Hello world');
    });
  });

  describe('TC-U-05: interrupt stops playback', () => {
    it('stops scheduled sources when serverContent.interrupted is true', async () => {
      const hook = await connectOpenHook();
      const onmessage = liveMocks.getOnmessage();

      await act(async () => {
        await onmessage!({
          serverContent: {
            modelTurn: { parts: [{ inlineData: { data: pcmBase64(8) } }] },
          },
        });
      });
      expect(createBufferSourceCallCount).toBeGreaterThan(0);

      await act(async () => {
        await onmessage!({ serverContent: { interrupted: true } });
      });

      expect(mockStop).toHaveBeenCalled();
      expect(hook.result.current.isSpeaking).toBe(false);
    });
  });

  describe('TC-U-06: sendInitialPrompt via sendRealtimeInput', () => {
    it('sendInitialPrompt sends greeting text through sendRealtimeInput', async () => {
      const hook = await connectOpenHook();

      await act(async () => {
        await hook.result.current.sendInitialPrompt();
      });

      expect(liveMocks.session.sendRealtimeInput).toHaveBeenCalledWith({
        text: LIVE_AUDIO_GREETING_TEXT,
      });
    });
  });

  describe('TC-U-10: tool-first message ordering', () => {
    it('invokes tool handler and skips audio for toolCall messages', async () => {
      const hook = await connectOpenHook();
      const onmessage = liveMocks.getOnmessage();
      createBufferSourceCallCount = 0;

      await act(async () => {
        await onmessage!({
          toolCall: {
            functionCalls: [{ id: 'fc-1', name: 'submit_user_email', args: { email: 'a@b.com' } }],
          },
          serverContent: {
            modelTurn: { parts: [{ inlineData: { data: pcmBase64(8) } }] },
          },
        });
      });

      expect(handleLiveAudioFunctionCallsMock).toHaveBeenCalled();
      expect(createBufferSourceCallCount).toBe(0);
      expect(hook.result.current.isSpeaking).toBe(false);
    });
  });
});
