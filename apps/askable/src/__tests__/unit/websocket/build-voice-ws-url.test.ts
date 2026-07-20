import { afterEach, describe, expect, it } from 'vitest';

import { buildVoiceWebSocketUrl } from '@/lib/websocket/build-voice-ws-url';

describe('buildVoiceWebSocketUrl', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('uses ASKABLE_BASE_URL hostname with WS_PORT in dev (cross-origin embed safe)', () => {
    process.env.NODE_ENV = 'development';
    process.env.WS_PORT = '3001';
    delete process.env.WS_PUBLIC_HOST;
    delete process.env.WS_HOSTNAME;
    delete process.env.WEBSOCKET_HOSTNAME;
    process.env.ASKABLE_BASE_URL = 'http://localhost:3000';

    const wsUrl = buildVoiceWebSocketUrl({
      sessionId: 'session_test',
      token: 'jwt-token',
      requestHost: 'localhost:3010',
      requestOrigin: 'http://localhost:3010',
    });

    expect(wsUrl).toBe(
      'ws://localhost:3001/api/voice/ws?sessionId=session_test&protocol=website&token=jwt-token',
    );
  });

  it('prefers ASKABLE_BASE_URL over WS_HOSTNAME in dev', () => {
    process.env.NODE_ENV = 'development';
    process.env.WS_PORT = '3001';
    process.env.WS_HOSTNAME = 'tunnel.example.com';
    process.env.ASKABLE_BASE_URL = 'http://localhost:3000';

    const wsUrl = buildVoiceWebSocketUrl({
      sessionId: 's1',
      token: 't1',
      requestHost: 'localhost:3010',
    });

    expect(wsUrl).toContain('ws://localhost:3001/api/voice/ws');
  });

  it('prefers WS_PUBLIC_HOST when set', () => {
    process.env.NODE_ENV = 'development';
    process.env.WS_PORT = '3001';
    process.env.WS_PUBLIC_HOST = 'askable-ws.local';
    process.env.ASKABLE_BASE_URL = 'http://localhost:3000';

    const wsUrl = buildVoiceWebSocketUrl({
      sessionId: 's1',
      token: 't1',
      requestHost: 'localhost:3010',
    });

    expect(wsUrl).toContain('ws://askable-ws.local:3001/api/voice/ws');
  });
});
