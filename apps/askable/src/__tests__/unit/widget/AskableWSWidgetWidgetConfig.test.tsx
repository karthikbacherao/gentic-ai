import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import '@/widget/askable-ws';

declare global {
  interface Window {
    askableWSWidget?: { destroy?: () => void };
    initAskableWSWidget?: (config: any) => any;
  }
}

describe('AskableWSWidget widget config from agent (UT-WID-WS-WIDGETCONFIG)', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    document.body.innerHTML = '';
    vi.useFakeTimers();
  });

  afterEach(() => {
    if (window.askableWSWidget?.destroy) {
      try {
        window.askableWSWidget.destroy();
      } catch {
        // ignore
      }
      window.askableWSWidget = undefined;
    }
    global.fetch = originalFetch;
    vi.useRealTimers();
  });

  it('shows default status text "Click to speak" when proxy returns no widgetConfig', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        wsUrl: 'ws://example.com/api/voice/ws?sessionId=test-session',
        sessionId: 'test-session',
      }),
    } as any);

    window.initAskableWSWidget?.({
      siteId: 'test-agent',
      apiBaseUrl: 'http://localhost:3000',
    });

    await vi.runAllTimersAsync();
    await Promise.resolve();
    await Promise.resolve();

    const host = document.getElementById('askable-ws-widget-host');
    expect(host).not.toBeNull();
    const status = host?.shadowRoot?.querySelector('.askable-status');
    expect(status).not.toBeNull();
    expect(status?.textContent).toBe('Click to speak');
  });

  it('shows default status text "Click to speak" when proxy returns widgetConfig with default statusTexts', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        wsUrl: 'ws://example.com/api/voice/ws?sessionId=test-session',
        sessionId: 'test-session',
        widgetConfig: {
          statusTexts: {
            clickToSpeak: 'Click to speak',
            connecting: 'Connecting...',
          },
        },
      }),
    } as any);

    window.initAskableWSWidget?.({
      siteId: 'test-agent',
      apiBaseUrl: 'http://localhost:3000',
    });

    await vi.runAllTimersAsync();
    await Promise.resolve();
    await Promise.resolve();

    const host = document.getElementById('askable-ws-widget-host');
    const status = host?.shadowRoot?.querySelector('.askable-status');
    expect(status?.textContent).toBe('Click to speak');
  });

  it('uses custom status text from proxy widgetConfig.statusTexts', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        wsUrl: 'ws://example.com/api/voice/ws?sessionId=test-session',
        sessionId: 'test-session',
        widgetConfig: {
          color: '#FF8E53',
          statusTexts: {
            clickToSpeak: 'Tap to talk',
            connecting: 'Connecting...',
            listening: 'Listening',
            speaking: 'Speaking',
          },
        },
      }),
    } as any);

    window.initAskableWSWidget?.({
      siteId: 'test-agent',
      apiBaseUrl: 'http://localhost:3000',
    });

    await vi.runAllTimersAsync();
    await Promise.resolve();
    await Promise.resolve();

    const host = document.getElementById('askable-ws-widget-host');
    const status = host?.shadowRoot?.querySelector('.askable-status');
    expect(status?.textContent).toBe('Tap to talk');
  });

  it('applies liquid glass styling to status area (backdrop-filter and translucent background)', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        wsUrl: 'ws://example.com/api/voice/ws?sessionId=test-session',
        sessionId: 'test-session',
      }),
    } as any);

    window.initAskableWSWidget?.({
      siteId: 'test-agent',
      apiBaseUrl: 'http://localhost:3000',
    });

    await vi.runAllTimersAsync();
    await Promise.resolve();
    await Promise.resolve();

    const host = document.getElementById('askable-ws-widget-host');
    const style = host?.shadowRoot?.querySelector('style');
    expect(style?.textContent).toBeDefined();
    const css = style?.textContent ?? '';
    expect(css).toContain('backdrop-filter');
    expect(css).toMatch(/rgba\(255,\s*255,\s*255,\s*0\.\d+\)/);
    expect(css).toContain('.askable-status');
  });

  it('applies size presets to mic button when data-size is provided (AS-WIDGET-2-4, sizing)', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        wsUrl: 'ws://example.com/api/voice/ws?sessionId=test-session',
        sessionId: 'test-session',
      }),
    } as any);

    // Small button: widget injects .askable-mic-button { width: 48px; height: 48px; }
    window.initAskableWSWidget?.({
      siteId: 'test-agent',
      apiBaseUrl: 'http://localhost:3000',
      size: 'small',
    });

    await vi.runAllTimersAsync();
    await Promise.resolve();
    await Promise.resolve();

    const hostSmall = document.getElementById('askable-ws-widget-host');
    const micSmall = hostSmall?.shadowRoot?.querySelector('.askable-mic-button') as HTMLElement | null;
    expect(micSmall).not.toBeNull();
    const styleSmall = hostSmall?.shadowRoot?.querySelector('style');
    expect(styleSmall?.textContent).toContain('48px');

    // Destroy and re-init with large: widget injects width/height 80px
    window.askableWSWidget?.destroy?.();
    document.body.innerHTML = '';

    window.initAskableWSWidget?.({
      siteId: 'test-agent',
      apiBaseUrl: 'http://localhost:3000',
      size: 'large',
    });

    await vi.runAllTimersAsync();
    await Promise.resolve();
    await Promise.resolve();

    const hostLarge = document.getElementById('askable-ws-widget-host');
    const micLarge = hostLarge?.shadowRoot?.querySelector('.askable-mic-button') as HTMLElement | null;
    expect(micLarge).not.toBeNull();
    const styleLarge = hostLarge?.shadowRoot?.querySelector('style');
    expect(styleLarge?.textContent).toContain('80px');
  });

  it('uses data-label / label config for accessible mic label (AS-WIDGET-2-4, branding/label)', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        wsUrl: 'ws://example.com/api/voice/ws?sessionId=test-session',
        sessionId: 'test-session',
      }),
    } as any);

    const customLabel = 'Talk to Askable Support';

    window.initAskableWSWidget?.({
      siteId: 'test-agent',
      apiBaseUrl: 'http://localhost:3000',
      label: customLabel,
    });

    await vi.runAllTimersAsync();
    await Promise.resolve();
    await Promise.resolve();

    const host = document.getElementById('askable-ws-widget-host');
    const micButton = host?.shadowRoot?.querySelector('.askable-mic-button') as HTMLElement | null;
    expect(micButton).not.toBeNull();
    expect(micButton?.getAttribute('aria-label')).toBe(customLabel);
  });
});
