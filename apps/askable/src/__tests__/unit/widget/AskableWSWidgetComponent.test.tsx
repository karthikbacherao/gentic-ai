import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderWithProviders, waitFor, act } from '@/test-utils/render';
import { AskableWSWidgetComponent } from '@/widget/askable-ws';

// UT-WID-WS-001/002: minimal unit coverage of the widget state machine using
// the internal React component and onStateChange callback. We mock WebSocket and
// media APIs to avoid real network/audio.

declare global {
  interface Window {
    __askableWsConnectionTimeout?: string;
  }
}

describe('AskableWSWidgetComponent state machine (UT-WID-WS-001/002)', () => {
  const originalWebSocket = global.WebSocket;
  const originalNavigator = global.navigator;

  beforeEach(() => {
    // Fast timeout for tests (also used by connection timeout + polling)
    window.__askableWsConnectionTimeout = '50';

    // Mock WebSocket that never opens (to trigger timeout path)
    class MockWebSocket {
      url: string;
      readyState = 0;
      onopen: (() => void) | null = null;
      onclose: ((event: any) => void) | null = null;
      onmessage: ((event: any) => void) | null = null;
      onerror: ((event: any) => void) | null = null;
      constructor(url: string) {
        this.url = url;
      }
      send() {}
      close() {
        this.readyState = 3;
        this.onclose && this.onclose({ code: 1000, reason: 'closed' });
      }
    }
    // @ts-expect-error assign mock
    global.WebSocket = MockWebSocket;

    // Mock mediaDevices and AudioContext to avoid real mic/audio
    // @ts-expect-error partial override
    global.navigator = {
      ...originalNavigator,
      mediaDevices: {
        getUserMedia: vi.fn().mockResolvedValue({ getTracks: () => [] }),
      },
    };

    // @ts-expect-error define minimal AudioContext on window
    (window as any).AudioContext = class {
      sampleRate = 24000;
      state: 'running' | 'suspended' = 'running';
      currentTime = 0;
      destination = {};
      createGain() {
        return { connect: vi.fn() };
      }
      createBuffer() {
        return { getChannelData: () => new Float32Array(0) };
      }
      createBufferSource() {
        return { connect: vi.fn(), start: vi.fn(), addEventListener: vi.fn() };
      }
      async resume() {
        this.state = 'running';
      }
    };
  });

  afterEach(() => {
    global.WebSocket = originalWebSocket;
    // @ts-expect-error restore
    global.navigator = originalNavigator;
    delete window.__askableWsConnectionTimeout;
    // @ts-expect-error cleanup
    delete (window as any).AudioContext;
    vi.clearAllMocks();
  });

  it('at least transitions into a connecting state when mic is clicked (UT-WID-WS-001)', async () => {
    const states: string[] = [];

    const onStateChange = (state: any) => {
      states.push(state.displayState);
    };

    // Trigger mic click via exposed API
    // We can simulate this by calling the handleMicClick through onMicApiReady
    let micApi: { handleMicClick: () => void } | null = null;
    await act(async () => {
      renderWithProviders(
        <AskableWSWidgetComponent
          language="en"
          wsUrl="ws://example.com/api/voice/ws?sessionId=test&token=abc"
          sessionId="session-test"
          onStateChange={onStateChange}
          onMicApiReady={(api) => {
            micApi = api;
          }}
        />,
      );
    });

    expect(micApi).not.toBeNull();
    await act(async () => {
      micApi!.handleMicClick();
    });

    await waitFor(() => {
      expect(states).toContain('Connecting...');
    }, { timeout: 500 });
  });
});

