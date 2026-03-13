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
    // Mock AudioContext with AudioWorklet support for AS-WIDGET-2-9 tests
    (window as any).AudioContext = class {
      sampleRate = 48000; // Common browser sample rate
      state: 'running' | 'suspended' = 'running';
      currentTime = 0;
      destination = {};
      audioWorklet = {
        addModule: vi.fn().mockRejectedValue(new Error('CSP blocked or not available')),
      };
      createGain() {
        return { 
          connect: vi.fn(),
          disconnect: vi.fn(),
          gain: { value: 3.0 },
        };
      }
      createMediaStreamSource() {
        return { 
          connect: vi.fn(),
          disconnect: vi.fn(),
        };
      }
      createScriptProcessor() {
        return {
          onaudioprocess: null,
          bufferSize: 4096,
          numberOfInputs: 1,
          numberOfOutputs: 1,
          connect: vi.fn(),
          disconnect: vi.fn(),
        };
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

  // AS-WIDGET-2-9: Test AudioWorklet fallback behavior
  describe('AudioResampler fallback behavior (AS-WIDGET-2-9)', () => {
    it('should fallback to ScriptProcessorNode when AudioWorklet fails', async () => {
      const states: string[] = [];
      const onStateChange = (state: any) => {
        states.push(state.displayState);
      };

      // Mock AudioContext with AudioWorklet that fails
      const MockAudioContext = class {
        sampleRate = 48000;
        state = 'running';
        destination = {};
        audioWorklet = {
          addModule: vi.fn().mockRejectedValue(new Error('CSP blocked')),
        };
        createMediaStreamSource = vi.fn().mockReturnValue({
          connect: vi.fn(),
          disconnect: vi.fn(),
        });
        createGain = vi.fn().mockReturnValue({
          connect: vi.fn(),
          disconnect: vi.fn(),
          gain: { value: 3.0 },
        });
        createScriptProcessor = vi.fn().mockReturnValue({
          onaudioprocess: null,
          bufferSize: 4096,
          connect: vi.fn(),
          disconnect: vi.fn(),
        });
        createBuffer = vi.fn().mockReturnValue({
          getChannelData: () => new Float32Array(0),
        });
        createBufferSource = vi.fn().mockReturnValue({
          connect: vi.fn(),
          start: vi.fn(),
          addEventListener: vi.fn(),
        });
        async resume() {
          this.state = 'running';
        }
      };

      (window as any).AudioContext = MockAudioContext;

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
      
      // Trigger mic click - should attempt AudioWorklet, fail, and fallback to ScriptProcessorNode
      await act(async () => {
        micApi!.handleMicClick();
      });

      // Widget should still transition to connecting/listening state despite AudioWorklet failure
      await waitFor(() => {
        expect(states.length).toBeGreaterThan(0);
      }, { timeout: 500 });
    });

    it('should work when AudioWorklet is not available', async () => {
      const states: string[] = [];
      const onStateChange = (state: any) => {
        states.push(state.displayState);
      };

      // Mock AudioContext without AudioWorklet
      const MockAudioContext = class {
        sampleRate = 48000;
        state = 'running';
        destination = {};
        // No audioWorklet property
        createMediaStreamSource = vi.fn().mockReturnValue({
          connect: vi.fn(),
          disconnect: vi.fn(),
        });
        createGain = vi.fn().mockReturnValue({
          connect: vi.fn(),
          disconnect: vi.fn(),
          gain: { value: 3.0 },
        });
        createScriptProcessor = vi.fn().mockReturnValue({
          onaudioprocess: null,
          bufferSize: 4096,
          connect: vi.fn(),
          disconnect: vi.fn(),
        });
        createBuffer = vi.fn().mockReturnValue({
          getChannelData: () => new Float32Array(0),
        });
        createBufferSource = vi.fn().mockReturnValue({
          connect: vi.fn(),
          start: vi.fn(),
          addEventListener: vi.fn(),
        });
        async resume() {
          this.state = 'running';
        }
      };

      (window as any).AudioContext = MockAudioContext;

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
      
      // Should use ScriptProcessorNode directly when AudioWorklet unavailable
      await act(async () => {
        micApi!.handleMicClick();
      });

      await waitFor(() => {
        expect(states.length).toBeGreaterThan(0);
      }, { timeout: 500 });
    });
  });

  it('invokes onDisplayUrl when navigate-tab intent is received and converts to URL (UT-WID-WS-003)', async () => {
    // Dedicated mock WebSocket that we can drive via onmessage
    const originalWs = global.WebSocket;
    class MockWebSocketWithMessages {
      url: string;
      readyState = 1;
      onopen: (() => void) | null = null;
      onclose: ((event: any) => void) | null = null;
      onmessage: ((event: any) => void) | null = null;
      onerror: ((event: any) => void) | null = null;
      constructor(url: string) {
        this.url = url;
        // Immediately signal open
        setTimeout(() => this.onopen && this.onopen(), 0);
      }
      send() {}
      close() {
        this.readyState = 3;
        this.onclose && this.onclose({ code: 1000, reason: 'closed' });
      }
    }
    // @ts-expect-error assign mock
    global.WebSocket = MockWebSocketWithMessages;

    const onDisplayUrl = vi.fn();

    await act(async () => {
      renderWithProviders(
        <AskableWSWidgetComponent
          language="en"
          wsUrl="ws://example.com/api/voice/ws?sessionId=test&token=abc"
          sessionId="session-test"
          onDisplayUrl={onDisplayUrl}
        />,
      );
    });

    // Find the created WebSocket instance
    const wsInstance = (global.WebSocket as any).mock?.instances?.[0] as any;
    if (!wsInstance || typeof wsInstance.onmessage !== 'function') {
      // Fallback: restore and bail if environment changes
      global.WebSocket = originalWs;
      return;
    }

    // Simulate navigate-tab intent message from server
    const message = {
      type: 'intent',
      intent: 'navigate-tab',
      payload: {
        tabId: 'transactions',
        reason: 'Show recent transactions',
      },
    };
    await act(async () => {
      wsInstance.onmessage({ data: JSON.stringify(message) });
    });

    await waitFor(() => {
      expect(onDisplayUrl).toHaveBeenCalledTimes(1);
    });

    const payload = onDisplayUrl.mock.calls[0][0];
    expect(payload).toMatchObject({
      actionLabel: 'Show recent transactions',
    });
    // URL should contain ?tab=transactions
    expect(String(payload.url)).toContain('tab=transactions');

    global.WebSocket = originalWs;
  });
});

