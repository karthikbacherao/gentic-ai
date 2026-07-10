/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * Shared voice-proxy WebSocket test helpers for integration tests.
 */

export class MockClientWebSocket {
  readyState = 1;
  sentMessages: string[] = [];
  closedWith: { code?: number; reason?: string } | null = null;
  private handlers: Record<string, (...args: unknown[]) => void> = {};
  upgradeReq = {
    headers: { host: 'localhost:3000', 'x-forwarded-proto': 'http' },
    secure: false,
  };

  on(event: string, handler: (...args: unknown[]) => void) {
    this.handlers[event] = handler;
  }

  close() {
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

export type GeminiTestSocket = {
  handlers: Record<string, (...args: unknown[]) => void>;
  sent: string[];
};

export function flush(ms = 50): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function completeGeminiHandshake(gemini: GeminiTestSocket): Promise<void> {
  gemini.handlers.open?.();
  await flush();
  gemini.handlers.message?.(Buffer.from(JSON.stringify({ setupComplete: {} })));
  await flush();
}

export async function simulateAssistantTextTurn(
  gemini: GeminiTestSocket,
  text: string,
): Promise<void> {
  gemini.handlers.message?.(
    Buffer.from(
      JSON.stringify({
        serverContent: { outputAudioTranscription: { text } },
      }),
    ),
  );
  await flush();
  gemini.handlers.message?.(
    Buffer.from(JSON.stringify({ serverContent: { turnComplete: true } })),
  );
  await flush();
}

export async function openVoiceProxySession(
  sessionOverrides: Record<string, unknown> = {},
): Promise<{
  sessionId: string;
  clientWs: MockClientWebSocket;
}> {
  const mod = await import('../lib/websocket/voice-proxy.js');
  const { storeSession, handleClientConnection } = mod as {
    storeSession: (sessionId: string, info: Record<string, unknown>) => Promise<void>;
    handleClientConnection: (
      clientWs: MockClientWebSocket,
      sessionId: string,
      protocol: string,
      req: { url: string; headers: Record<string, string> },
    ) => Promise<void>;
  };

  const sessionId = `it-vp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  await storeSession(sessionId, {
    sessionId,
    siteId: 'it-multimodal-site',
    fingerprint: 'it-fingerprint',
    apiKey: 'integration-test-api-key',
    model: 'models/gemini-3.1-flash-live-preview',
    language: 'en',
    systemPrompt: 'You are a helpful integration test assistant.',
    collectDataEnabled: false,
    enableEcommerce: false,
    enableHandoff: false,
    formFields: [],
    ...sessionOverrides,
  });

  const clientWs = new MockClientWebSocket();
  await handleClientConnection(clientWs, sessionId, 'website', {
    url: '/ws',
    headers: { 'user-agent': 'Vitest-VoiceProxy-Harness' },
  });

  return { sessionId, clientWs };
}

export function resetVoiceProxyHarness(): void {
  process.env.TS_NODE_REGISTERED = 'true';
  process.env.NODE_ENV = 'test';
}
