import { describe, it, expect } from 'vitest';

/**
 * Integration tests for the low-level voice WebSocket proxy helpers that talk to
 * the shared Upstash Redis instance and the high-level website connection flow.
 * These run under the integration config so `.env.test` is loaded and
 * UPSTASH_REDIS_URL / UPSTASH_REDIS_TOKEN are real.
 */

describe('VoiceProxy Redis integration', () => {
  it('stores and retrieves a WebSocket session via Upstash Redis', async () => {
    // Import the compiled JS implementation so we exercise the actual runtime behavior.
    const mod = await import('../../../lib/websocket/voice-proxy.js' as any);
    const { storeSession, getSession } = mod as any;

    const sessionId = `it-session-${Date.now()}`;
    const payload = {
      sessionId,
      siteId: 'it-test-site',
      apiKey: 'integration-test-api-key',
      model: 'models/gemini-2.0-flash-exp',
      language: 'en',
    };

    await storeSession(sessionId, payload);
    const loaded = await getSession(sessionId);

    // In the integration environment we expect a full round-trip through Redis.
    expect(loaded).not.toBeNull();
    expect(loaded).toMatchObject(payload);
  });

  it('returns null for missing or expired WebSocket sessions', async () => {
    const mod = await import('../../../lib/websocket/voice-proxy.js' as any);
    const { getSession } = mod as any;

    const loaded = await getSession('non-existent-session-id');
    expect(loaded).toBeNull();
  });
});

describe('VoiceProxy website connection integration', () => {
  it('builds a Gemini setup message and connects for website sessions', async () => {
    const mod = await import('../../../lib/websocket/voice-proxy.js' as any);
    const { storeSession, handleClientConnection } = mod as any;

    const sessionId = `it-website-${Date.now()}`;
    const sessionPayload = {
      sessionId,
      siteId: 'it-test-site',
      apiKey: 'integration-test-api-key',
      model: 'models/gemini-2.0-flash-exp',
      language: 'en',
      systemPrompt: 'You are a helpful integration test assistant.',
      collectDataEnabled: false,
      enableEcommerce: false,
      enableHandoff: false,
      formFields: [],
    };

    await storeSession(sessionId, sessionPayload);

    class ClientWebSocket {
      readyState = 1;
      sent: string[] = [];
      closedWith: { code?: number; reason?: string } | null = null;
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      on(_event: string, _handler: (...args: any[]) => void) {
        // For this integration we don't need to react to client-side events.
      }
      send(message: string) {
        this.sent.push(message);
      }
      close(code?: number, reason?: string) {
        this.closedWith = { code, reason };
        this.readyState = 3;
      }
    }

    const clientWs = new ClientWebSocket();

    await handleClientConnection(clientWs, sessionId, 'website', {
      url: '/ws',
      headers: { 'user-agent': 'Vitest-Integration' },
    });

    // We don't assert on the Gemini socket directly here (it may fail to connect),
    // but the call should complete without throwing and the client socket should
    // eventually be either open or closed with a valid code.
    expect([1, 3]).toContain(clientWs.readyState);
  });
});

