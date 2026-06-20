/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * Unit tests for playground ws-session route (TC-A-03).
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { checkQuota, incrementQuota } from '../../../lib/redis';
import { getResolvedVoiceName, validateOrigin } from '../../../lib/db/agentConfig';
import { buildVoiceSessionSystemPrompt } from '../../../lib/user-section/build-voice-session-prompt';
import { generateWebSocketToken } from '../../../lib/jwt';
import { storeSession } from '../../../lib/websocket/session-storage';
import { getConnectionPathAgentConfig } from '../../../lib/db/connection-path-agent-config';

vi.mock('@/lib/redis', () => ({
  checkQuota: vi.fn(),
  incrementQuota: vi.fn(),
}));

vi.mock('@/lib/db/agentConfig', () => ({
  getAgentConfigBySiteId: vi.fn(),
  getResolvedVoiceName: vi.fn(() => 'voice-1'),
  validateOrigin: vi.fn(),
}));

vi.mock('@/lib/db/connection-path-agent-config', () => ({
  getConnectionPathAgentConfig: vi.fn(),
}));

vi.mock('@/lib/user-section/build-voice-session-prompt', () => ({
  buildVoiceSessionSystemPrompt: vi.fn(() => Promise.resolve('ENHANCED_PROMPT')),
}));

vi.mock('@/lib/jwt', () => ({
  generateWebSocketToken: vi.fn(() => 'jwt-token'),
}));

vi.mock('@/lib/websocket/session-storage', () => ({
  storeSession: vi.fn(),
}));

function buildRequest(body: unknown, origin: string | null = 'https://example.com') {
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

describe('POST /api/playground/ws-session', () => {
  const checkQuotaMock = checkQuota as unknown as ReturnType<typeof vi.fn>;
  const validateOriginMock = validateOrigin as unknown as ReturnType<typeof vi.fn>;
  const storeSessionMock = storeSession as unknown as ReturnType<typeof vi.fn>;
  const getConnectionPathAgentConfigMock = getConnectionPathAgentConfig as unknown as ReturnType<
    typeof vi.fn
  >;

  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = {
      ...originalEnv,
      NODE_ENV: 'test',
      GOOGLE_GENERATIVE_AI_API_KEY: 'test-api-key',
    };

    getConnectionPathAgentConfigMock.mockResolvedValue({
      tenantId: 'tenant-1',
      userId: 'user-1',
      systemPrompt: 'PROMPT',
      languageCode: 'en',
      allowedDomains: ['example.com'],
      collectDataEnabled: false,
      enableEcommerce: false,
      enableHandoff: false,
      widgetUi: {},
    });
    validateOriginMock.mockReturnValue(true);
    checkQuotaMock.mockResolvedValue(true);
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.resetModules();
  });

  it('TC-A-03: uses central ASKABLE_NATIVE_AUDIO_MODEL_ID in stored session', async () => {
    process.env.ASKABLE_NATIVE_AUDIO_MODEL_ID = 'gemini-playground-model';
    vi.resetModules();

    const { POST: postWithOverride } = await import('../../../app/api/playground/ws-session/route');
    const { storeSession: storeSessionFresh } = await import('../../../lib/websocket/session-storage');
    const storeSessionFreshMock = storeSessionFresh as unknown as ReturnType<typeof vi.fn>;

    getConnectionPathAgentConfigMock.mockResolvedValue({
      tenantId: 'tenant-1',
      userId: 'user-1',
      systemPrompt: 'PROMPT',
      languageCode: 'en',
      allowedDomains: ['example.com'],
      collectDataEnabled: false,
      enableEcommerce: false,
      enableHandoff: false,
      widgetUi: {},
    });
    validateOriginMock.mockReturnValue(true);
    checkQuotaMock.mockResolvedValue(true);

    const req = buildRequest({
      siteId: 'site-1',
      fingerprint: 'fp-1',
      language: 'en',
      playground: { agentKind: 'support' },
    });
    const res = await postWithOverride(req);
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(storeSessionFreshMock).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        model: 'models/gemini-playground-model',
        playgroundModelId: 'gemini-playground-model',
      }),
    );
    expect(data.model).toBe('models/gemini-playground-model');
  });
});
