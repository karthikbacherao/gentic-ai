/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * Hoisted ws mock for voice-proxy tests. Import this module first in test files.
 */

import { vi } from 'vitest';

const geminiSockets = vi.hoisted(
  () =>
    [] as Array<{
      url?: string;
      readyState: number;
      handlers: Record<string, (...args: unknown[]) => void>;
      sent: string[];
    }>,
);

vi.mock('ws', () => {
  class MockGeminiWebSocket {
    url: string;
    readyState = 1;
    handlers: Record<string, (...args: unknown[]) => void> = {};
    sent: string[] = [];

    constructor(url: string) {
      this.url = url;
      geminiSockets.push(this);
    }

    on(event: string, handler: (...args: unknown[]) => void) {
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

  return MockGeminiWebSocket;
});

export function getGeminiTestSockets() {
  return geminiSockets;
}

export function clearGeminiTestSockets(): void {
  geminiSockets.length = 0;
}
