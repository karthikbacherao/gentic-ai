/**
 * Shared ws-multi session mint helpers (Askable playground + dashboard BFF).
 */

export type AskableWsMultiInteractionMode = 'text' | 'voice';

export type AskableWsMultiSessionMintRuntime = {
  sessionEndpoint?: string;
  getSessionMintHeaders?: () => Record<string, string>;
};

export type AskableWsMultiSessionResponse = {
  wsUrl: string;
  sessionId: string;
  token?: string;
  qualifier?: string;
  mode?: string;
  widgetType?: string;
};

export function readAskableWsMultiSessionMintRuntime(): AskableWsMultiSessionMintRuntime | null {
  if (typeof window === 'undefined') {
    return null;
  }
  return (
    (window as unknown as { __ASKABLE_WS_MULTI_SESSION_MINT__?: AskableWsMultiSessionMintRuntime })
      .__ASKABLE_WS_MULTI_SESSION_MINT__ ?? null
  );
}

export function resolveSessionMintUrl(apiBaseUrl: string, sessionEndpoint?: string): string {
  const runtime = readAskableWsMultiSessionMintRuntime();
  const endpoint = sessionEndpoint || runtime?.sessionEndpoint;
  if (endpoint) {
    if (endpoint.startsWith('http://') || endpoint.startsWith('https://')) {
      return endpoint;
    }
    return endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  }
  const base = apiBaseUrl.replace(/\/$/, '');
  return `${base}/api/playground/ws-session`;
}

export function buildSessionRequestBody(params: {
  siteId: string;
  fingerprint: string;
  language?: string;
  interactionMode: AskableWsMultiInteractionMode;
  layout?: 'panel' | 'chat';
  playgroundExtras?: Record<string, unknown>;
}): Record<string, unknown> {
  const isTextMode = params.interactionMode === 'text';
  return {
    siteId: params.siteId,
    fingerprint: params.fingerprint,
    language: params.language || 'en',
    playground: {
      widgetType: 'askable-ws-multi',
      mode: isTextMode ? 'live-api-text' : undefined,
      layout: params.layout || 'panel',
      ...params.playgroundExtras,
    },
  };
}

export async function createAskableWsMultiSession(params: {
  siteId: string;
  apiBaseUrl?: string;
  sessionEndpoint?: string;
  sessionMintHeaders?: Record<string, string>;
  language?: string;
  fingerprint: string;
  interactionMode: AskableWsMultiInteractionMode;
  layout?: 'panel' | 'chat';
  playgroundExtras?: Record<string, unknown>;
}): Promise<AskableWsMultiSessionResponse> {
  const runtime = readAskableWsMultiSessionMintRuntime();
  const url = resolveSessionMintUrl(params.apiBaseUrl || '', params.sessionEndpoint);
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(runtime?.getSessionMintHeaders?.() ?? {}),
    ...(params.sessionMintHeaders ?? {}),
  };

  const response = await fetch(url, {
    method: 'POST',
    headers,
    credentials: 'same-origin',
    body: JSON.stringify(
      buildSessionRequestBody({
        siteId: params.siteId,
        fingerprint: params.fingerprint,
        language: params.language,
        interactionMode: params.interactionMode,
        layout: params.layout,
        playgroundExtras: params.playgroundExtras,
      }),
    ),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      typeof data.error === 'string' ? data.error : `HTTP ${response.status}`,
    );
  }
  if (!data.wsUrl || !data.sessionId) {
    throw new Error('Invalid session response');
  }
  return data as AskableWsMultiSessionResponse;
}
