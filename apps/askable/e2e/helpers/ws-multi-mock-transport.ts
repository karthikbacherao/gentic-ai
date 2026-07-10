import type { Page } from '@playwright/test';

export type WsMultiMockOptions = {
  emitWorkflowStatus?: boolean;
  acceptAttachments?: boolean;
};

const MOCK_SESSION_RESPONSE = {
  wsUrl:
    'ws://e2e-mock.local/ws?sessionId=e2e-ws-multi-session&protocol=website&sampleRate=16000',
  sessionId: 'e2e-ws-multi-session',
  qualifier: 'live-api-multimodal',
  mode: 'live-api-text',
} as const;

/** Mock `/api/playground/ws-session` for mode switches that recreate sessions. */
export async function installWsMultiFetchMock(page: Page): Promise<void> {
  await page.addInitScript((session) => {
    window.localStorage.removeItem('askable-ws-multi-layout');

    const originalFetch = window.fetch.bind(window);
    window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      const url = String(input);
      if (url.includes('/api/playground/ws-session')) {
        return new Response(JSON.stringify(session), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return originalFetch(input, init);
    };
  }, MOCK_SESSION_RESPONSE);
}

/** Install deterministic WebSocket + ws-session mocks before navigation. */
export async function installWsMultiMockTransport(
  page: Page,
  options: WsMultiMockOptions = {},
): Promise<void> {
  await installWsMultiFetchMock(page);

  await page.addInitScript((opts) => {

    class MockWebSocket {
      static CONNECTING = 0;
      static OPEN = 1;
      static CLOSING = 2;
      static CLOSED = 3;
      readyState = MockWebSocket.CONNECTING;
      url: string;
      onerror: ((event: Event) => void) | null = null;
      onclose: ((event: CloseEvent) => void) | null = null;
      private pendingMessages: MessageEvent[] = [];
      private openEmitted = false;
      private messageHandler: ((event: MessageEvent) => void) | null = null;
      private openHandler: ((event: Event) => void) | null = null;

      constructor(url: string | URL) {
        this.url = String(url);

        Object.defineProperty(this, 'onopen', {
          configurable: true,
          enumerable: true,
          get: () => this.openHandler,
          set: (handler: ((event: Event) => void) | null) => {
            this.openHandler = handler;
            this.tryEmitOpen();
          },
        });

        Object.defineProperty(this, 'onmessage', {
          configurable: true,
          enumerable: true,
          get: () => this.messageHandler,
          set: (handler: ((event: MessageEvent) => void) | null) => {
            this.messageHandler = handler;
            this.flushMessages();
          },
        });

        window.setTimeout(() => this.tryEmitOpen(), 0);
      }

      private tryEmitOpen() {
        if (this.openEmitted || !this.openHandler) {
          return;
        }
        this.openEmitted = true;
        this.readyState = MockWebSocket.OPEN;
        this.openHandler(new Event('open'));
        if (opts.emitWorkflowStatus) {
          this.enqueueMessage(
            new MessageEvent('message', {
              data: JSON.stringify({
                type: 'workflow_status',
                workflowId: 'wf_e2e_123',
                status: 'running',
                message: 'Running step 1',
                progress: 0.4,
              }),
            }),
          );
        }
        this.flushMessages();
      }

      private enqueueMessage(event: MessageEvent) {
        if (this.messageHandler) {
          this.messageHandler(event);
          return;
        }
        this.pendingMessages.push(event);
      }

      private flushMessages() {
        if (!this.messageHandler || this.pendingMessages.length === 0) {
          return;
        }
        const queued = [...this.pendingMessages];
        this.pendingMessages = [];
        for (const event of queued) {
          this.messageHandler(event);
        }
      }

      send(data: string) {
        if (!opts.acceptAttachments) {
          return;
        }
        try {
          const parsed = JSON.parse(data) as {
            type?: string;
            attachmentId?: string;
            fileName?: string;
            mimeType?: string;
            sizeBytes?: number;
          };
          if (parsed.type !== 'attachment_chunk') {
            return;
          }
          this.enqueueMessage(
            new MessageEvent('message', {
              data: JSON.stringify({
                type: 'attachment_accepted',
                attachmentId: parsed.attachmentId || 'att_e2e',
                fileName: parsed.fileName || 'e2e-image.png',
                mimeType: parsed.mimeType || 'image/png',
                sizeBytes: parsed.sizeBytes || 0,
              }),
            }),
          );
        } catch {
          // ignore malformed outbound frames in harness
        }
      }

      close() {
        this.readyState = MockWebSocket.CLOSED;
        this.onclose?.(new CloseEvent('close'));
      }
    }

    Object.defineProperty(window, 'WebSocket', {
      configurable: true,
      writable: true,
      value: MockWebSocket,
    });
  }, options);
}

export function wsMultiHarnessPath(query?: {
  layout?: string;
  mode?: string;
  mock?: boolean;
  workflow?: boolean;
  liveVideo?: boolean;
}): string {
  const params = new URLSearchParams();
  if (query?.layout) {
    params.set('layout', query.layout);
  }
  if (query?.mode) {
    params.set('mode', query.mode);
  }
  if (query?.mock) {
    params.set('mock', '1');
  }
  if (query?.workflow) {
    params.set('workflow', '1');
  }
  if (query?.liveVideo) {
    params.set('liveVideo', '1');
  }
  const suffix = params.toString();
  return suffix ? `/e2e/ws-multi?${suffix}` : '/e2e/ws-multi';
}
