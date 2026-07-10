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

vi.mock('@/lib/user-section/build-multimodal-session-prompt', () => ({
  buildMultimodalSessionSystemPrompt: vi.fn(() => Promise.resolve('MULTIMODAL_PROMPT')),
}));

vi.mock('@/lib/conversation-summary', () => ({
  storeLiveChatSessionMarker: vi.fn(() => Promise.resolve()),
}));

vi.mock('@/lib/jwt', () => ({
  generateWebSocketToken: vi.fn(() => 'jwt-token'),
}));

vi.mock('@/lib/websocket/session-storage', () => ({
  storeSession: vi.fn(),
}));

function buildRequest(
  body: unknown,
  options: {
    origin?: string | null;
    internalToken?: string | null;
    sessionSource?: string | null;
  } = {},
) {
  const origin = options.origin === undefined ? 'https://example.com' : options.origin;
  return {
    headers: {
      get: (name: string) => {
        const key = name.toLowerCase();
        if (key === 'origin') return origin;
        if (key === 'host') return 'example.com';
        if (key === 'x-askable-internal-token') return options.internalToken ?? null;
        if (key === 'x-askable-session-source') return options.sessionSource ?? null;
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

  it('P1-U07: multimodal mode sets qualifier and multimodal model id', async () => {
    const { POST } = await import('../../../app/api/playground/ws-session/route');
    const { buildMultimodalSessionSystemPrompt } = await import(
      '../../../lib/user-section/build-multimodal-session-prompt'
    );
    const buildMultimodalMock = buildMultimodalSessionSystemPrompt as unknown as ReturnType<
      typeof vi.fn
    >;

    const req = buildRequest({
      siteId: 'site-1',
      fingerprint: 'fp-mm',
      playground: {
        widgetType: 'askable-ws-multi',
        mode: 'live-api-text',
      },
    });
    const res = await POST(req);
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(buildMultimodalMock).toHaveBeenCalled();
    expect(storeSessionMock).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        qualifier: 'live-api-multimodal',
        widgetType: 'askable-ws-multi',
        textModeSuppressAudio: true,
        model: 'models/gemini-3.1-flash-live-preview',
      }),
    );
    expect(data.qualifier).toBe('live-api-multimodal');
    expect(data.mode).toBe('live-api-text');
    expect(data.widgetType).toBe('askable-ws-multi');
  });

  it('P4-I02: internal dashboard mint uses source dashboard in multimodal prompt', async () => {
    process.env.ASKABLE_INTERNAL_SERVICE_TOKEN = 'dashboard-internal-token';
    vi.resetModules();

    const { POST } = await import('../../../app/api/playground/ws-session/route');
    const { buildMultimodalSessionSystemPrompt } = await import(
      '../../../lib/user-section/build-multimodal-session-prompt'
    );
    const buildMultimodalMock = buildMultimodalSessionSystemPrompt as unknown as ReturnType<
      typeof vi.fn
    >;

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

    const req = buildRequest(
      {
        siteId: 'site-1',
        fingerprint: 'fp-dashboard',
        playground: {
          widgetType: 'askable-ws-multi',
          mode: 'live-api-text',
        },
      },
      {
        origin: null,
        internalToken: 'dashboard-internal-token',
        sessionSource: 'dashboard',
      },
    );

    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(validateOriginMock).not.toHaveBeenCalled();
    expect(checkQuotaMock).not.toHaveBeenCalled();
    expect(buildMultimodalMock).toHaveBeenCalledWith(
      expect.objectContaining({
        siteId: 'site-1',
        mergeCtx: expect.objectContaining({
          source: 'dashboard',
        }),
      }),
    );
  });
});
