import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import '@/widget/askable-ws';

declare global {
  interface Window {
    askableWSWidget?: any;
    initAskableWSWidget?: (config: any) => any;
  }
}

describe('AskableWSWidget auto-open (UT-WID-WS-AUTOOPEN)', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    // jsdom provides document/body; ensure clean body per test
    document.body.innerHTML = '';

    // Mock fetch for /api/voice/proxy so widget can initialize
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        wsUrl: 'ws://example.com/api/voice/ws?sessionId=test-session',
        sessionId: 'test-session',
      }),
    } as any);

    vi.useFakeTimers();
  });

  afterEach(() => {
    global.fetch = originalFetch;
    vi.useRealTimers();
  });

  it('supports autoOpen and autoOpenDelayMs config without throwing', async () => {
    expect(typeof window.initAskableWSWidget).toBe('function');

    // This call exercises the new config surface; we only assert that
    // it does not throw during initialization (including async init).
    const create = () =>
      window.initAskableWSWidget?.({
        siteId: 'test-agent',
        apiBaseUrl: 'http://localhost:3000',
        position: 'bottom-right',
        language: 'en',
        autoOpen: true,
        autoOpenDelayMs: 500,
      });

    expect(create).not.toThrow();

    // Let any pending timers (including auto-open delay) run
    await vi.runAllTimersAsync();

    // Basic sanity check: host element should exist
    const host = document.getElementById('askable-ws-widget-host');
    expect(host).not.toBeNull();
  });
});

