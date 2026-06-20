/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * TC-I-01: widget-session and voice-proxy resolve the same native-audio model.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { checkQuota, incrementQuota } from '../../../lib/redis';
import { getAgentConfigBySiteId, validateOrigin } from '../../../lib/db/agentConfig';
import { getConnectionPathAgentConfig } from '../../../lib/db/connection-path-agent-config';

vi.mock('@/lib/redis', () => ({
  checkQuota: vi.fn(),
  incrementQuota: vi.fn(),
}));

vi.mock('@/lib/db/agentConfig', () => ({
  getAgentConfigBySiteId: vi.fn(),
  getResolvedVoiceName: vi.fn(() => 'Orus'),
  validateOrigin: vi.fn(),
}));

vi.mock('@/lib/db/connection-path-agent-config', () => ({
  getConnectionPathAgentConfig: vi.fn(),
}));

vi.mock('@/lib/user-section/build-voice-session-prompt', () => ({
  buildVoiceSessionSystemPrompt: vi.fn(() => Promise.resolve('PROMPT')),
}));

vi.mock('@/lib/jwt', () => ({
  generateWebSocketToken: vi.fn(() => 'jwt'),
}));

vi.mock('@/lib/websocket/session-storage', () => ({
  storeSession: vi.fn(),
}));

function buildRequest(body: unknown, origin = 'https://example.com') {
  return {
    headers: {
      get: (name: string) => {
        const key = name.toLowerCase();
        if (key === 'origin') return origin;
        if (key === 'host') return 'example.com';
        return null;
      },
    },
    json: async () => body,
  } as any;
}

const agentConfig = {
  tenantId: 'tenant-1',
  userId: 'user-1',
  systemPrompt: 'PROMPT',
  languageCode: 'en',
  allowedDomains: ['example.com'],
  collectDataEnabled: false,
  enableEcommerce: false,
  enableHandoff: false,
  widgetUi: {},
};

describe('native audio session model consistency (TC-I-01)', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = {
      ...originalEnv,
      NODE_ENV: 'test',
      GOOGLE_GENERATIVE_AI_API_KEY: 'test-api-key',
      GCP_PROJECT_ID: 'project-123',
    };
    vi.mocked(getAgentConfigBySiteId).mockResolvedValue({
      systemPrompt: 'PROMPT',
      allowedDomains: ['example.com'],
      enableEcommerce: false,
    } as any);
    vi.mocked(getConnectionPathAgentConfig).mockResolvedValue(agentConfig as any);
    vi.mocked(validateOrigin).mockReturnValue(true);
    vi.mocked(checkQuota).mockResolvedValue(true);
    vi.mocked(incrementQuota).mockResolvedValue(undefined);
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.resetModules();
  });

  it('widget-session ephemeral token and voice-proxy session use the same model id', async () => {
    process.env.ASKABLE_NATIVE_AUDIO_MODEL_ID = 'gemini-tc-i01-model';
    vi.resetModules();

    const fetchMock = vi.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      text: async () => JSON.stringify({ token: 'ephemeral', expiresIn: 300 }),
    } as Response);

    const { POST: widgetSessionPOST } = await import('../../../app/api/askable/widget-session/route');
    const { POST: voiceProxyPOST } = await import('../../../app/api/voice/proxy/route');
    const { storeSession: storeSessionFresh } = await import('../../../lib/websocket/session-storage');
    const { getAgentConfigBySiteId: getAgentFresh } = await import('../../../lib/db/agentConfig');
    const { getConnectionPathAgentConfig: getConnectionFresh } = await import(
      '../../../lib/db/connection-path-agent-config',
    );
    const { validateOrigin: validateOriginFresh } = await import('../../../lib/db/agentConfig');
    const { checkQuota: checkQuotaFresh } = await import('../../../lib/redis');
    const storeSessionMock = storeSessionFresh as unknown as ReturnType<typeof vi.fn>;

    vi.mocked(getAgentFresh).mockResolvedValue({
      systemPrompt: 'PROMPT',
      allowedDomains: ['example.com'],
      enableEcommerce: false,
    } as any);
    vi.mocked(getConnectionFresh).mockResolvedValue(agentConfig as any);
    vi.mocked(validateOriginFresh).mockReturnValue(true);
    vi.mocked(checkQuotaFresh).mockResolvedValue(true);

    const widgetRes = await widgetSessionPOST(
      buildRequest({
        siteId: 'site-1',
        fingerprint: 'fp-1',
        language: 'en',
        mode: 'native-audio',
      }),
    );
    expect(widgetRes.status).toBe(200);

    const [, fetchInit] = fetchMock.mock.calls[0] as [string, RequestInit];
    const tokenBody = JSON.parse(String(fetchInit.body));
    const widgetModel = tokenBody.config.liveConnectConstraints.model as string;

    const proxyRes = await voiceProxyPOST(
      buildRequest({ siteId: 'site-1', fingerprint: 'fp-1', language: 'en' }),
    );
    expect(proxyRes.status).toBe(200);

    const proxySession = storeSessionMock.mock.calls[0]?.[1] as { model: string };
    expect(widgetModel).toBe('models/gemini-tc-i01-model');
    expect(proxySession.model).toBe('models/gemini-tc-i01-model');
    expect(widgetModel).toBe(proxySession.model);
  });
});
