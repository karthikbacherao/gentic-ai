/**
 * Build the browser-facing voice-proxy WebSocket URL for a minted session.
 *
 * Cross-origin embeds (dashboard, customer sites) must not inherit the HTTP
 * request Host when a separate dev ws-server is used — use ASKABLE_BASE_URL /
 * WS_PUBLIC_HOST so the client always reaches Askable's voice-proxy port.
 */

export type BuildVoiceWebSocketUrlParams = {
  sessionId: string;
  token: string;
  requestHost?: string | null;
  requestOrigin?: string | null;
  forwardedProto?: string | null;
};

function resolveHostnameFromUrl(value: string | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed) {
    return null;
  }
  try {
    return new URL(trimmed).hostname;
  } catch {
    return null;
  }
}

function resolveWsHostname(requestHostname: string): string {
  const fromPublic = process.env.WS_PUBLIC_HOST?.trim();
  if (fromPublic) {
    return fromPublic;
  }

  const isProduction = process.env.NODE_ENV === 'production';
  if (!isProduction) {
    const fromAskableBase = resolveHostnameFromUrl(process.env.ASKABLE_BASE_URL);
    if (fromAskableBase) {
      return fromAskableBase;
    }
    const fromNextPublic = resolveHostnameFromUrl(process.env.NEXT_PUBLIC_APP_URL);
    if (fromNextPublic) {
      return fromNextPublic;
    }
    const fromAskablePublic = resolveHostnameFromUrl(process.env.ASKABLE_PUBLIC_URL);
    if (fromAskablePublic) {
      return fromAskablePublic;
    }
    if (requestHostname === 'localhost' || requestHostname === '127.0.0.1') {
      return requestHostname;
    }
  }

  const fromWsHostname =
    process.env.WS_HOSTNAME?.trim() || process.env.WEBSOCKET_HOSTNAME?.trim();
  if (fromWsHostname) {
    return fromWsHostname;
  }

  return requestHostname;
}

export function buildVoiceWebSocketUrl(params: BuildVoiceWebSocketUrlParams): string {
  const { sessionId, token, requestHost, requestOrigin, forwardedProto } = params;
  const protocol =
    requestOrigin?.startsWith('https') || forwardedProto === 'https' ? 'wss' : 'ws';

  const isProduction = process.env.NODE_ENV === 'production';
  const host = requestHost || 'localhost:3000';
  const requestHostname = host.split(':')[0];
  const wsHostname = resolveWsHostname(requestHostname);
  const configuredWsHostname =
    process.env.WS_PUBLIC_HOST?.trim() ||
    process.env.WS_HOSTNAME?.trim() ||
    process.env.WEBSOCKET_HOSTNAME?.trim() ||
    resolveHostnameFromUrl(process.env.ASKABLE_BASE_URL) ||
    resolveHostnameFromUrl(process.env.NEXT_PUBLIC_APP_URL) ||
    resolveHostnameFromUrl(process.env.ASKABLE_PUBLIC_URL);
  const wsPort = process.env.WS_PORT;
  const useSeparateWsServer = Boolean(wsPort && !isProduction);

  const query = `sessionId=${sessionId}&protocol=website&token=${encodeURIComponent(token)}`;

  if (useSeparateWsServer) {
    return `${protocol}://${wsHostname}:${wsPort}/api/voice/ws?${query}`;
  }

  if (isProduction) {
    const productionHost = configuredWsHostname || 'askable-ws.gentic.in';
    return `wss://${productionHost}/api/voice/ws?${query}`;
  }

  const hostPort = host.includes(':') ? host.split(':')[1] : null;
  const isStandardPort = hostPort === '80' || hostPort === '443' || !hostPort;
  if (isStandardPort) {
    return `${protocol}://${wsHostname}/api/voice/ws?${query}`;
  }
  return `${protocol}://${wsHostname}:${hostPort}/api/voice/ws?${query}`;
}
