import fs from 'node:fs';
import path from 'node:path';
import type { Page, Route } from '@playwright/test';

export const DASHBOARD_E2E_AGENT_A = {
  id: 'e2e-multimodal-agent-a',
  name: 'E2E Multimodal Agent A',
  status: 'active',
  configuration: { description: 'Primary E2E multimodal agent' },
} as const;

export const DASHBOARD_E2E_AGENT_B = {
  id: 'e2e-multimodal-agent-b',
  name: 'E2E Multimodal Agent B',
  status: 'draft',
  configuration: { description: 'Secondary E2E multimodal agent' },
} as const;

export const DASHBOARD_E2E_USER = {
  id: 'e2e-dashboard-user',
  email: 'e2e@gentic.in',
  name: 'E2E Operator',
  tenantId: 'gentic-e2e',
  role: 'admin',
} as const;

const MOCK_SESSION_RESPONSE = {
  wsUrl:
    'ws://e2e-mock.local/ws?sessionId=e2e-ws-multi-session&protocol=website&sampleRate=16000',
  sessionId: 'e2e-ws-multi-session',
  qualifier: 'live-api-multimodal',
  mode: 'live-api-text',
} as const;

export type DashboardPlaygroundMockOptions = {
  emitWorkflowStatus?: boolean;
  acceptAttachments?: boolean;
  replyToText?: boolean;
  agents?: Array<typeof DASHBOARD_E2E_AGENT_A | typeof DASHBOARD_E2E_AGENT_B>;
};

function askableWidgetBundlePath(): string {
  return path.resolve(process.cwd(), '../askable/public/askable-ws-multi.js');
}

export async function installDashboardPlaygroundFetchMock(
  page: Page,
  agents: DashboardPlaygroundMockOptions['agents'] = [DASHBOARD_E2E_AGENT_A, DASHBOARD_E2E_AGENT_B],
): Promise<void> {
  await page.addInitScript((payload) => {
    window.localStorage.setItem(
      'auth',
      JSON.stringify({
        user: payload.user,
        session: { access_token: 'e2e-dashboard-test-token' },
      }),
    );
    window.localStorage.removeItem('askable-ws-multi-layout');

    const originalFetch = window.fetch.bind(window);
    window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      const url =
        typeof input === 'string'
          ? input
          : input instanceof URL
            ? input.href
            : input.url;
      if (url.includes('/api/auth/session')) {
        return new Response(JSON.stringify({ success: true, user: payload.user }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.includes('/api/gentic/admin/agents')) {
        return new Response(JSON.stringify({ agents: payload.agents }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.includes('/api/gentic/admin/playground/ws-session')) {
        return new Response(JSON.stringify(payload.session), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.includes('/api/playground/ws-session')) {
        return new Response(JSON.stringify(payload.session), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return originalFetch(input, init);
    };
  }, {
    user: DASHBOARD_E2E_USER,
    agents,
    session: MOCK_SESSION_RESPONSE,
  });
}

export async function installAskableWidgetBundleRoute(page: Page): Promise<void> {
  const bundlePath = askableWidgetBundlePath();
  if (!fs.existsSync(bundlePath)) {
    throw new Error(
      `Missing askable widget bundle at ${bundlePath}. Build askable ws-multi before running dashboard E2E.`,
    );
  }

  await page.route('**/askable-ws-multi.js', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/javascript',
      path: bundlePath,
    });
  });
}

export async function installDashboardPlaygroundWsMockTransport(
  page: Page,
  options: DashboardPlaygroundMockOptions = {},
): Promise<void> {
  await page.addInitScript((opts) => {
    class MockWebSocket extends EventTarget {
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
        super();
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
        if (this.openEmitted) {
          return;
        }
        this.openEmitted = true;
        this.readyState = MockWebSocket.OPEN;
        const openEvent = new Event('open');
        this.openHandler?.(openEvent);
        this.dispatchEvent(openEvent);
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
        }
        this.dispatchEvent(event);
        if (!this.messageHandler) {
          this.pendingMessages.push(event);
        }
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
        try {
          const parsed = JSON.parse(data) as {
            type?: string;
            text?: string;
            turnId?: string;
            attachmentId?: string;
            fileName?: string;
            mimeType?: string;
            sizeBytes?: number;
          };

          if (opts.replyToText && parsed.type === 'text' && parsed.text?.trim()) {
            const turnId = parsed.turnId || 'assistant_e2e';
            this.enqueueMessage(
              new MessageEvent('message', {
                data: JSON.stringify({
                  type: 'text_delta',
                  text: 'E2E reply: ',
                  turnId,
                }),
              }),
            );
            this.enqueueMessage(
              new MessageEvent('message', {
                data: JSON.stringify({
                  type: 'text',
                  text: `E2E reply: ${parsed.text.trim()}`,
                  turnId,
                }),
              }),
            );
            return;
          }

          if (!opts.acceptAttachments || parsed.type !== 'attachment_chunk') {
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
        const closeEvent = new CloseEvent('close');
        this.onclose?.(closeEvent);
        this.dispatchEvent(closeEvent);
      }
    }

    const OriginalWebSocket = window.WebSocket;
    const PatchedWebSocket = function (
      this: WebSocket,
      url: string | URL,
      protocols?: string | string[],
    ) {
      if (String(url).includes('e2e-mock.local')) {
        return new MockWebSocket(url) as unknown as WebSocket;
      }
      return new OriginalWebSocket(url, protocols);
    } as unknown as typeof WebSocket;

    PatchedWebSocket.CONNECTING = OriginalWebSocket.CONNECTING;
    PatchedWebSocket.OPEN = OriginalWebSocket.OPEN;
    PatchedWebSocket.CLOSING = OriginalWebSocket.CLOSING;
    PatchedWebSocket.CLOSED = OriginalWebSocket.CLOSED;
    PatchedWebSocket.prototype = OriginalWebSocket.prototype;

    window.WebSocket = PatchedWebSocket;
  }, options);
}

export async function installDashboardPlaygroundMocks(
  page: Page,
  options: DashboardPlaygroundMockOptions = {},
): Promise<void> {
  await installDashboardPlaygroundFetchMock(page, options.agents);
  await installAskableWidgetBundleRoute(page);
  await installDashboardPlaygroundWsMockTransport(page, {
    emitWorkflowStatus: options.emitWorkflowStatus,
    acceptAttachments: options.acceptAttachments,
    replyToText: options.replyToText ?? true,
  });
}

export function trackPlaygroundChatRoute(page: Page): { wasCalled: () => boolean } {
  let called = false;

  const handler = async (route: Route) => {
    called = true;
    await route.fulfill({
      status: 410,
      contentType: 'application/json',
      body: JSON.stringify({ error: 'REST playground chat removed' }),
    });
  };

  void page.route('**/api/gentic/admin/playground/chat', handler);

  return {
    wasCalled: () => called,
  };
}
