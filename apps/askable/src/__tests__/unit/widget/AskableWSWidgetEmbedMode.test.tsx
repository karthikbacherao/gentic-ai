import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type AskableWSWidget from '@/widget/askable-ws';

declare global {
  interface Window {
    askableWSWidget?: AskableWSWidget;
    initAskableWSWidget?: (config: any) => AskableWSWidget;
  }
}

/**
 * UT-WID-WS-EMBED: basic coverage for embed mode (AS-WIDGET-2-6).
 *
 * These tests exercise the non-React wrapper that mounts the widget into
 * either an explicit embed container or falls back to document.body.
 */
describe('AskableWSWidget embed mode (UT-WID-WS-EMBED)', () => {
  const originalFetch = global.fetch;

  beforeEach(async () => {
    document.body.innerHTML = '';

    // Mock fetch for /api/voice/proxy so widget can initialize
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        wsUrl: 'ws://example.com/api/voice/ws?sessionId=test-session',
        sessionId: 'test-session',
      }),
    } as any);

    // Import widget module after setting up globals so auto-init and
    // initAskableWSWidget are available.
    await import('@/widget/askable-ws');
  });

  afterEach(() => {
    global.fetch = originalFetch;
    document.body.innerHTML = '';
    vi.resetModules();
  });

  async function waitForHostElement(timeoutMs = 500): Promise<HTMLElement | null> {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      const host = document.getElementById('askable-ws-widget-host') as HTMLElement | null;
      if (host) return host;
      // Yield to allow pending microtasks from fetch/init to run
      // eslint-disable-next-line no-await-in-loop
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    return document.getElementById('askable-ws-widget-host') as HTMLElement | null;
  }

  it('mounts inside an explicit embed container when embed=true and embedContainer selector provided', async () => {
    expect(typeof window.initAskableWSWidget).toBe('function');

    // Create explicit embed container
    const container = document.createElement('div');
    container.id = 'embed-target';
    document.body.appendChild(container);

    window.initAskableWSWidget?.({
      siteId: 'test-agent',
      apiBaseUrl: 'http://localhost:3000',
      embed: true,
      embedContainer: '#embed-target',
      language: 'en',
    });

    const host = await waitForHostElement();
    expect(host).not.toBeNull();
    expect(host?.parentElement).toBe(container);
  });

  it('falls back to document.body when embed=true and no valid embedContainer is provided', async () => {
    expect(typeof window.initAskableWSWidget).toBe('function');

    window.initAskableWSWidget?.({
      siteId: 'test-agent',
      apiBaseUrl: 'http://localhost:3000',
      embed: true,
      // embedContainer intentionally omitted / invalid
      embedContainer: '#does-not-exist',
      language: 'en',
    });

    const host = await waitForHostElement();
    expect(host).not.toBeNull();
    expect(host?.parentElement).toBe(document.body);
  });
});

