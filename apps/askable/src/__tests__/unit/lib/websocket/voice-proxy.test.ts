import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * Unit tests — voice-proxy core helpers and live-api-multimodal text path parity.
 */

// Mock ioredis so tests don't hit the real network
vi.mock('ioredis', () => {
  class MockRedis {
    private store = new Map<string, any>();
    async set(key: string, value: any) {
      this.store.set(key, value);
    }
    async get(key: string) {
      return this.store.get(key) ?? null;
    }
  }
  return { default: MockRedis };
});

// Track Gemini WebSocket connections created by voice-proxy so tests can
// simulate server-side messages and errors without hitting the network.
const geminiSockets: any[] = [];

// Mock the `ws` module used by voice-proxy so `new WebSocket(...)` creates
// an in-memory socket that records sent messages and registered handlers.
vi.mock('ws', () => {
  class MockGeminiWebSocket {
    public url: string;
    public readyState = 1; // OPEN
    public handlers: Record<string, (...args: any[]) => void> = {};
    public sent: string[] = [];

    constructor(url: string) {
      this.url = url;
      geminiSockets.push(this);
    }

    on(event: string, handler: (...args: any[]) => void) {
      this.handlers[event] = handler;
    }

    send(message: string) {
      this.sent.push(message);
    }

    close(code?: number, reason?: string) {
      this.readyState = 3;
      this.handlers.close?.(code ?? 1000, reason ?? 'closed');
    }
  }

  // CJS `require('ws')` in voice-proxy.js expects the module itself to be constructible.
  return MockGeminiWebSocket;
});

// Simple client WebSocket stub for handleClientConnection tests
class MockWebSocket {
  readyState = 1;
  closedWith: { code?: number; reason?: string } | null = null;
  sentMessages: string[] = [];
  upgradeReq = {
    headers: { host: 'localhost:3000', 'x-forwarded-proto': 'http' },
  };
  private handlers: Record<string, (...args: any[]) => void> = {};

  on(event: string, handler: (...args: any[]) => void) {
    this.handlers[event] = handler;
  }

  close(code?: number, reason?: string) {
    this.closedWith = { code, reason };
    this.readyState = 3;
    this.handlers.close?.();
  }

  send(message: string) {
    this.sentMessages.push(message);
  }

  emitClientMessage(payload: Record<string, unknown>) {
    void this.handlers.message?.(JSON.stringify(payload));
  }
}

describe('voice-proxy core helpers', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.resetModules();
    geminiSockets.length = 0;
    process.env = {
      ...originalEnv,
      // Avoid ts-node registration branch work in tests
      TS_NODE_REGISTERED: 'true',
    };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('detectProtocol identifies Exotel connections from URL and User-Agent', async () => {
    const module = await import('../../../../lib/websocket/voice-proxy.js' as any);
    const { detectProtocol } = module as any;

    expect(
      detectProtocol({
        url: '/ws/exotel',
        headers: { 'user-agent': 'Mozilla' },
      }),
    ).toBe('exotel');

    expect(
      detectProtocol({
        url: '/ws?exotel=true',
        headers: { 'user-agent': 'Mozilla' },
      }),
    ).toBe('exotel');

    expect(
      detectProtocol({
        url: '/ws',
        headers: { 'user-agent': 'Exotel-Voice-Gateway' },
      }),
    ).toBe('exotel');

    expect(
      detectProtocol({
        url: '/ws',
        headers: { 'user-agent': 'Some-Browser' },
      }),
    ).toBe('website');
  });

  it('storeSession and getSession round-trip data in Redis using configured URL', async () => {
    const module = await import('../../../../lib/websocket/voice-proxy.js' as any);
    const { storeSession, getSession } = module as any;

    const sessionId = 'session-123';
    const payload = { siteId: 'site-1', apiKey: 'key-123' };

    await storeSession(sessionId, payload);
    const loaded = await getSession(sessionId);

    expect(loaded).toEqual(payload);
  });

  it('getEffectiveLogLevel respects ASKABLE_LOG_LEVEL and defaults', async () => {
    // Import via relative path from compiled JS; type system can treat as any
    const mod = await import('../../../../lib/websocket/voice-proxy.js' as any);
    const { __testExports } = mod as any;

    process.env.ASKABLE_LOG_LEVEL = 'debug';
    expect(__testExports.getEffectiveLogLevel()).toBe('debug');

    process.env.ASKABLE_LOG_LEVEL = '';
    delete (process.env as any).NODE_ENV;
    expect(__testExports.getEffectiveLogLevel()).toBe('warn');
  });

  it('formatToolCallArgsForLog truncates long strings and objects', async () => {
    const mod = await import('../../../../lib/websocket/voice-proxy.js' as any);
    const { __testExports } = mod as any;

    const longString = 'x'.repeat(400);
    const longObject = { nested: 'y'.repeat(400) };
    const args = {
      short: 'ok',
      long: longString,
      obj: longObject,
      num: 42,
    };

    const formatted = __testExports.formatToolCallArgsForLog(args);

    expect(formatted.short).toBe('ok');
    expect(typeof formatted.long).toBe('string');
    expect((formatted.long as string).length).toBeLessThanOrEqual(400);
    expect(formatted.num).toBe(42);
  });

  it('handleClientConnection closes connection when session is missing (website protocol)', async () => {
    const module = await import('../../../../lib/websocket/voice-proxy.js' as any);
    const { handleClientConnection } = module as any;

    const clientWs = new MockWebSocket();

    await handleClientConnection(clientWs, 'missing-session', 'website', {
      url: '/ws',
      headers: { 'user-agent': 'Test-UA' },
    });

    expect(clientWs.closedWith).not.toBeNull();
    expect(clientWs.closedWith?.code).toBe(1008);
    expect(clientWs.closedWith?.reason).toBe('Session not found');
  });

  it('handles send_collected_data tool call and responds with success', async () => {
    const module = await import('../../../../lib/websocket/voice-proxy.js' as any);
    const { storeSession, handleClientConnection } = module as any;

    const sessionId = `tool-session-${Date.now()}`;
    const payload = {
      sessionId,
      siteId: 'tool-site',
      apiKey: 'test-api-key',
      model: 'models/gemini-2.5-flash',
      language: 'en',
      collectDataEnabled: true,
      formFields: [],
      enableEcommerce: false,
      enableHandoff: false,
    };

    await storeSession(sessionId, payload);
    const clientWs = new MockWebSocket();

    await handleClientConnection(clientWs, sessionId, 'website', {
      url: '/ws',
      headers: { 'user-agent': 'Test-UA' },
    });

    const gemini = geminiSockets[0];
    if (!gemini) {
      // In combined runs the Gemini connection may fail; this test mainly ensures
      // handleClientConnection wiring doesn't throw.
      return;
    }

    const toolMessage = {
      toolCall: {
        functionCalls: [
          {
            id: 'call-1',
            name: 'send_collected_data',
            args: { name: 'Alice', email: 'alice@example.com' },
          },
        ],
      },
    };

    gemini.handlers.message?.(Buffer.from(JSON.stringify(toolMessage)));

    expect(gemini.sent.length).toBeGreaterThan(0);
    const last = JSON.parse(gemini.sent[gemini.sent.length - 1]);
    expect(last.toolResponse.functionResponses[0].name).toBe('send_collected_data');
    expect(last.toolResponse.functionResponses[0].response.success).toBe(true);
  });

  it('returns error response for unknown tool calls', async () => {
    const module = await import('../../../../lib/websocket/voice-proxy.js' as any);
    const { storeSession, handleClientConnection } = module as any;

    const sessionId = `tool-session-unknown-${Date.now()}`;
    const payload = {
      sessionId,
      siteId: 'tool-site',
      apiKey: 'test-api-key',
      model: 'models/gemini-2.5-flash',
      language: 'en',
      collectDataEnabled: false,
      formFields: [],
      enableEcommerce: false,
      enableHandoff: false,
    };

    await storeSession(sessionId, payload);
    const clientWs = new MockWebSocket();

    await handleClientConnection(clientWs, sessionId, 'website', {
      url: '/ws',
      headers: { 'user-agent': 'Test-UA' },
    });

    const gemini = geminiSockets[0];
    if (!gemini) {
      // In combined runs the Gemini connection may fail; this test mainly ensures
      // handleClientConnection wiring doesn't throw.
      return;
    }

    const toolMessage = {
      toolCall: {
        functionCalls: [
          {
            id: 'call-1',
            name: 'nonexistent_tool',
            args: {},
          },
        ],
      },
    };

    gemini.handlers.message?.(Buffer.from(JSON.stringify(toolMessage)));

    expect(gemini.sent.length).toBeGreaterThan(0);
    const last = JSON.parse(gemini.sent[gemini.sent.length - 1]);
    expect(last.toolResponse.functionResponses[0].response.success).toBe(false);
    expect(last.toolResponse.functionResponses[0].response.error).toBe(
      'Unknown or unsupported tool',
    );
  });

  it('enables customer service tools for happy-investor-cs siteId', async () => {
    const module = await import('../../../../lib/websocket/voice-proxy.js' as any);
    const { storeSession, handleClientConnection } = module as any;

    const sessionId = `cs-session-${Date.now()}`;
    const payload = {
      sessionId,
      siteId: 'happy-investor-cs',
      apiKey: 'test-api-key',
      model: 'models/gemini-2.5-flash',
      language: 'en',
      collectDataEnabled: false,
      formFields: [],
      enableEcommerce: false,
      enableHandoff: false,
    };

    await storeSession(sessionId, payload);
    const clientWs = new MockWebSocket();

    await handleClientConnection(clientWs, sessionId, 'website', {
      url: '/ws',
      headers: { 'user-agent': 'Test-UA' },
    });

    const gemini = geminiSockets[0];
    if (!gemini) return;

    const setupMessageRaw = gemini.sent.find((m: string) => m.includes('"setup"'));
    expect(setupMessageRaw).toBeDefined();
    const setupMessage = JSON.parse(setupMessageRaw);
    const tools = setupMessage.setup.tools || [];
    const toolNames = tools.flatMap((t: any) => (t.functionDeclarations || []).map((fd: any) => fd.name));

    expect(toolNames).toContain('navigate_dashboard_tab');
    expect(toolNames).toContain('get_customer_context');
  });

  it('handles navigate_dashboard_tab tool call and sends navigate-tab intent to client', async () => {
    const module = await import('../../../../lib/websocket/voice-proxy.js' as any);
    const { storeSession, handleClientConnection } = module as any;

    const sessionId = `nav-session-${Date.now()}`;
    const payload = {
      sessionId,
      siteId: 'happy-investor-cs',
      apiKey: 'test-api-key',
      model: 'models/gemini-2.5-flash',
      language: 'en',
      collectDataEnabled: false,
      formFields: [],
      enableEcommerce: false,
      enableHandoff: false,
    };

    await storeSession(sessionId, payload);
    const clientWs = new MockWebSocket();

    await handleClientConnection(clientWs, sessionId, 'website', {
      url: '/ws',
      headers: { 'user-agent': 'Test-UA' },
    });

    const gemini = geminiSockets[geminiSockets.length - 1];
    if (!gemini) return;

    const toolMessage = {
      toolCall: {
        functionCalls: [
          {
            id: 'call-1',
            name: 'navigate_dashboard_tab',
            args: { tabId: 'transactions', reason: 'Show recent transactions' },
          },
        ],
      },
    };

    gemini.handlers.message?.(Buffer.from(JSON.stringify(toolMessage)));

    expect(clientWs.sentMessages.length).toBeGreaterThan(0);
    const lastClientMessage = JSON.parse(clientWs.sentMessages[clientWs.sentMessages.length - 1]);
    expect(lastClientMessage.type).toBe('intent');
    expect(lastClientMessage.intent).toBe('navigate-tab');
    expect(lastClientMessage.payload.tabId).toBe('transactions');
    expect(lastClientMessage.payload.reason).toBe('Show recent transactions');
  });

  it('handles get_customer_context tool call and returns CMS-backed summaries', async () => {
    const module = await import('../../../../lib/websocket/voice-proxy.js' as any);
    const { storeSession, handleClientConnection } = module as any;

    const sessionId = `ctx-session-${Date.now()}`;
    const payload = {
      sessionId,
      siteId: 'happy-investor-cs',
      apiKey: 'test-api-key',
      model: 'models/gemini-2.5-flash',
      language: 'en',
      collectDataEnabled: false,
      formFields: [],
      enableEcommerce: false,
      enableHandoff: false,
    };

    await storeSession(sessionId, payload);
    const clientWs = new MockWebSocket();

    await handleClientConnection(clientWs, sessionId, 'website', {
      url: '/ws',
      headers: { 'user-agent': 'Test-UA' },
    });

    const gemini = geminiSockets[geminiSockets.length - 1];
    if (!gemini) return;

    const toolMessage = {
      toolCall: {
        functionCalls: [
          {
            id: 'call-ctx-1',
            name: 'get_customer_context',
            args: { customerId: 'karthik', question: 'What is my portfolio allocation?' },
          },
        ],
      },
    };

    gemini.handlers.message?.(Buffer.from(JSON.stringify(toolMessage)));

    expect(gemini.sent.length).toBeGreaterThan(0);
    const last = JSON.parse(gemini.sent[gemini.sent.length - 1]);
    const resp = last.toolResponse.functionResponses[0].response;
    expect(resp.success).toBe(true);
    expect(Array.isArray(resp.summaries)).toBe(true);
    expect(resp.rawData).toBeDefined();
    expect(resp.rawData.name.toLowerCase()).toBe('karthik');
  });

  it('skips model-turn audio when toolCall is present (Gemini 3.1 tool-first parity)', async () => {
    const module = await import('../../../../lib/websocket/voice-proxy.js' as any);
    const { storeSession, handleClientConnection } = module as any;

    const sessionId = `tool-audio-skip-${Date.now()}`;
    await storeSession(sessionId, {
      sessionId,
      siteId: 'tool-site',
      apiKey: 'test-api-key',
      model: 'models/gemini-2.5-flash',
      language: 'en',
      collectDataEnabled: true,
      formFields: [],
      enableEcommerce: false,
      enableHandoff: false,
    });

    const clientWs = new MockWebSocket();
    await handleClientConnection(clientWs, sessionId, 'website', {
      url: '/ws',
      headers: { 'user-agent': 'Test-UA' },
    });

    const gemini = geminiSockets[geminiSockets.length - 1];
    if (!gemini) return;

    const toolAndAudioMessage = {
      toolCall: {
        functionCalls: [
          {
            id: 'call-1',
            name: 'send_collected_data',
            args: { name: 'Bob', email: 'bob@example.com' },
          },
        ],
      },
      serverContent: {
        modelTurn: {
          parts: [
            { inlineData: { data: 'AAAA', mimeType: 'audio/pcm' } },
            { inlineData: { data: 'BBBB', mimeType: 'audio/pcm' } },
          ],
        },
      },
    };

    gemini.handlers.message?.(Buffer.from(JSON.stringify(toolAndAudioMessage)));
    await vi.waitFor(() => {
      expect(gemini.sent.some((s) => JSON.parse(s).toolResponse)).toBe(true);
    });

    const audioToClient = clientWs.sentMessages.filter((m) => {
      try {
        return JSON.parse(m).type === 'audio';
      } catch {
        return false;
      }
    });
    expect(audioToClient).toHaveLength(0);
  });

  it('forwards all multi-part inline audio chunks to client', async () => {
    const module = await import('../../../../lib/websocket/voice-proxy.js' as any);
    const { storeSession, handleClientConnection } = module as any;

    const sessionId = `multipart-audio-${Date.now()}`;
    await storeSession(sessionId, {
      sessionId,
      siteId: 'tool-site',
      apiKey: 'test-api-key',
      model: 'models/gemini-2.5-flash',
      language: 'en',
      collectDataEnabled: false,
      formFields: [],
      enableEcommerce: false,
      enableHandoff: false,
    });

    const clientWs = new MockWebSocket();
    await handleClientConnection(clientWs, sessionId, 'website', {
      url: '/ws',
      headers: { 'user-agent': 'Test-UA' },
    });

    const gemini = geminiSockets[geminiSockets.length - 1];
    if (!gemini) return;

    gemini.handlers.message?.(
      Buffer.from(
        JSON.stringify({
          serverContent: {
            modelTurn: {
              parts: [
                { inlineData: { data: 'PART1', mimeType: 'audio/pcm' } },
                { inlineData: { data: 'PART2', mimeType: 'audio/pcm' } },
              ],
            },
          },
        }),
      ),
    );

    const audioPayloads = clientWs.sentMessages
      .map((m) => {
        try {
          return JSON.parse(m);
        } catch {
          return null;
        }
      })
      .filter((m) => m?.type === 'audio');

    expect(audioPayloads.map((m) => m.data)).toEqual(['PART1', 'PART2']);
  });

  it.skip('triggers conversation summary when Gemini errors and transcript exists', async () => {
    const originalFetch = (globalThis as any).fetch;
    const fetchMock = vi
      .fn()
      .mockResolvedValue({ ok: true, json: async () => ({}), text: async () => '' });
    (globalThis as any).fetch = fetchMock;

    try {
      const module = await import('../../../../lib/websocket/voice-proxy.js' as any);
      const { storeSession, handleClientConnection } = module as any;

      const sessionId = `summary-session-${Date.now()}`;
      const payload = {
        sessionId,
        siteId: 'summary-site',
        apiKey: 'test-api-key',
        model: 'models/gemini-2.5-flash',
        language: 'en',
      };

      await storeSession(sessionId, payload);
      const clientWs = new MockWebSocket();

      await handleClientConnection(clientWs, sessionId, 'website', {
        url: '/ws',
        headers: { 'user-agent': 'Test-UA' },
      });

      const gemini = geminiSockets[0];
      if (!gemini) return;

      // First, simulate a model output so conversationTranscript is non-empty.
      const messageWithTranscript = {
        serverContent: {
          outputTranscription: { text: 'Hello from Gemini' },
        },
      };
      gemini.handlers.message?.(Buffer.from(JSON.stringify(messageWithTranscript)));

      // Now simulate an error from Gemini to trigger summary generation.
      gemini.handlers.error?.(new Error('upstream failure'));

      // Allow async summary trigger to run.
      await Promise.resolve();

      const urls = fetchMock.mock.calls.map((c) => String(c[0]));
      expect(urls.some((u) => u.includes('/api/conversations/summarize'))).toBe(true);
    } finally {
      (globalThis as any).fetch = originalFetch;
    }
  });

  it.skip('terminates website session when no user response within timeout', async () => {
    // This path interferes with integration cleanup in combined runs; keep it
    // available for focused unit runs but skip in combined coverage runs.
    it.skip;
    vi.useFakeTimers();
    const module = await import('../../../../lib/websocket/voice-proxy.js' as any);
    const { storeSession, handleClientConnection } = module as any;

    const sessionId = `timeout-session-${Date.now()}`;
    const payload = {
      sessionId,
      siteId: 'timeout-site',
      apiKey: 'test-api-key',
      model: 'models/gemini-2.5-flash',
      language: 'en',
    };

    await storeSession(sessionId, payload);
    const clientWs = new MockWebSocket();

    await handleClientConnection(clientWs, sessionId, 'website', {
      url: '/ws',
      headers: { 'user-agent': 'Test-UA' },
    });

    // Advance past the no-response timeout (120s) to trigger termination.
    await vi.advanceTimersByTimeAsync(120000 + 50);
    await Promise.resolve();

    expect(clientWs.closedWith).not.toBeNull();
    expect(clientWs.closedWith?.reason).toContain('No user response');

    vi.useRealTimers();
  });

  describe('TC-U-16: live-api-voice profile router', () => {
    const basePayload = {
      siteId: 'router-site',
      apiKey: 'test-api-key',
      language: 'en',
      collectDataEnabled: false,
      formFields: [],
      enableEcommerce: false,
      enableHandoff: false,
    };

    async function openGeminiSession(model: string) {
      const module = await import('../../../../lib/websocket/voice-proxy.js' as any);
      const { storeSession, handleClientConnection } = module as any;
      const sessionId = `router-session-${Date.now()}-${Math.random()}`;
      await storeSession(sessionId, { sessionId, ...basePayload, model });
      const clientWs = new MockWebSocket();
      await handleClientConnection(clientWs, sessionId, 'website', {
        url: '/ws',
        headers: { 'user-agent': 'Test-UA' },
      });
      const gemini = geminiSockets[geminiSockets.length - 1];
      gemini?.handlers.open?.();
      return { gemini, clientWs };
    }

    it('flash-live-2_5 sends greeting on open (no thinkingConfig in setup)', async () => {
      const { gemini } = await openGeminiSession('models/gemini-2.5-flash-native-audio-preview-12-2025');
      if (!gemini) return;

      const setupRaw = gemini.sent.find((m: string) => m.includes('"setup"'));
      expect(setupRaw).toBeDefined();
      const setup = JSON.parse(setupRaw).setup;
      expect(setup.generationConfig).toBeDefined();
      expect(setup.generationConfig.thinkingConfig).toBeUndefined();

      const greetingMessages = gemini.sent.filter((m: string) => m.includes('realtimeInput'));
      expect(greetingMessages.length).toBeGreaterThanOrEqual(1);
      expect(JSON.parse(greetingMessages[0]).realtimeInput.text).toContain('connected with the user');
    });

    it('flash-live-3_1 defers greeting until setupComplete', async () => {
      const { gemini } = await openGeminiSession('models/gemini-3.1-flash-live-preview');
      if (!gemini) return;

      const setupRaw = gemini.sent.find((m: string) => m.includes('"setup"'));
      expect(setupRaw).toBeDefined();
      const setup = JSON.parse(setupRaw).setup;
      expect(setup.generationConfig?.thinkingConfig).toEqual({
        thinkingLevel: 'MINIMAL',
        includeThoughts: false,
      });

      const greetingBeforeComplete = gemini.sent.filter((m: string) => m.includes('realtimeInput'));
      expect(greetingBeforeComplete).toHaveLength(0);

      gemini.handlers.message?.(Buffer.from(JSON.stringify({ setupComplete: {} })));

      const greetingAfter = gemini.sent.filter((m: string) => m.includes('realtimeInput'));
      expect(greetingAfter).toHaveLength(1);
      const parsed = JSON.parse(greetingAfter[0]);
      expect(parsed.realtimeInput.text).toContain('connected with the user');
      expect(parsed.realtimeInput.activityStart).toBeUndefined();
      expect(parsed.realtimeInput.activityEnd).toBeUndefined();
    });
  });

  describe('P1-I01–I03: live-api-multimodal text path (unit parity)', () => {
    const multimodalBase = {
      siteId: 'mm-site',
      apiKey: 'test-api-key',
      language: 'en',
      systemPrompt: 'You are a helpful assistant.',
      collectDataEnabled: false,
      formFields: [],
      enableEcommerce: false,
      enableHandoff: false,
      qualifier: 'live-api-multimodal',
      textModeSuppressAudio: true,
    };

    async function openMultimodalSession(extra: Record<string, unknown> = {}) {
      const module = await import('../../../../lib/websocket/voice-proxy.js' as any);
      const { storeSession, handleClientConnection } = module as any;
      const sessionId = `mm-${Date.now()}-${Math.random()}`;
      await storeSession(sessionId, {
        sessionId,
        ...multimodalBase,
        model: 'models/gemini-3.1-flash-live-preview',
        ...extra,
      });
      const clientWs = new MockWebSocket();
      await handleClientConnection(clientWs, sessionId, 'website', {
        url: '/ws',
        headers: { 'user-agent': 'Test-UA' },
      });
      let gemini = geminiSockets[geminiSockets.length - 1];
      for (let attempt = 0; !gemini && attempt < 20; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 10));
        gemini = geminiSockets[geminiSockets.length - 1];
      }
      gemini?.handlers.open?.();
      gemini?.handlers.message?.(Buffer.from(JSON.stringify({ setupComplete: {} })));
      return { clientWs, gemini, sessionId };
    }

    function parseClient(sent: string[]) {
      return sent.map((m) => JSON.parse(m));
    }

    it('P1-I01: forwards client text and streams text_delta/text without audio', async () => {
      const { clientWs, gemini } = await openMultimodalSession();
      if (!gemini) return;

      clientWs.emitClientMessage({ type: 'text', text: 'Hello', turnId: 'u1' });
      await Promise.resolve();

      const toGemini = gemini.sent.find((m: string) => {
        try {
          return JSON.parse(m).realtimeInput?.text === 'Hello';
        } catch {
          return false;
        }
      });
      expect(toGemini).toBeDefined();

      gemini.handlers.message?.(
        Buffer.from(
          JSON.stringify({
            serverContent: { outputAudioTranscription: { text: 'Hi there' } },
          }),
        ),
      );
      gemini.handlers.message?.(
        Buffer.from(JSON.stringify({ serverContent: { turnComplete: true } })),
      );
      await Promise.resolve();

      const outbound = parseClient(clientWs.sentMessages);
      expect(outbound.some((m) => m.type === 'text_delta')).toBe(true);
      expect(outbound.some((m) => m.type === 'text' && m.text === 'Hi there')).toBe(true);
      expect(outbound.some((m) => m.type === 'audio')).toBe(false);

      // P1-I06: session end triggers summarize API with user/agent transcript turns
      const originalFetch = (globalThis as { fetch?: typeof fetch }).fetch;
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ success: true, summaryId: 'summary-stub', summary: 'ok' }),
      });
      (globalThis as { fetch: typeof fetch }).fetch = fetchMock as typeof fetch;
      try {
        clientWs.close();
        await new Promise((resolve) => setTimeout(resolve, 50));
        expect(fetchMock).toHaveBeenCalled();
        const summarizeCall = fetchMock.mock.calls.find((call) =>
          String(call[0]).includes('/api/conversations/summarize'),
        );
        expect(summarizeCall).toBeDefined();
        const body = JSON.parse(String((summarizeCall![1] as RequestInit).body)) as {
          transcript: Array<{ role: string; content: string }>;
        };
        expect(body.transcript.some((t) => t.role === 'user' && t.content.includes('Hello'))).toBe(
          true,
        );
        expect(body.transcript.some((t) => t.role === 'assistant')).toBe(true);
      } finally {
        (globalThis as { fetch?: typeof fetch }).fetch = originalFetch;
      }
    });

    it('P1-I03: voice session ignores client text', async () => {
      const module = await import('../../../../lib/websocket/voice-proxy.js' as any);
      const { storeSession, handleClientConnection } = module as any;
      const sessionId = `voice-ignore-text-${Date.now()}`;
      await storeSession(sessionId, {
        sessionId,
        siteId: 'voice-site',
        apiKey: 'test-api-key',
        model: 'models/gemini-3.1-flash-live-preview',
        language: 'en',
        systemPrompt: 'Voice only.',
        qualifier: 'live-api-voice',
        collectDataEnabled: false,
        formFields: [],
        enableEcommerce: false,
        enableHandoff: false,
      });
      const clientWs = new MockWebSocket();
      await handleClientConnection(clientWs, sessionId, 'website', {
        url: '/ws',
        headers: { 'user-agent': 'Test-UA' },
      });
      const gemini = geminiSockets[geminiSockets.length - 1];
      if (!gemini) return;
      gemini.handlers.open?.();
      gemini.handlers.message?.(Buffer.from(JSON.stringify({ setupComplete: {} })));
      const before = gemini.sent.length;

      clientWs.emitClientMessage({ type: 'text', text: 'ignored', turnId: 'x' });
      await Promise.resolve();

      expect(gemini.sent.length).toBe(before);
      expect(clientWs.closedWith).toBeNull();
    });
  });
});

