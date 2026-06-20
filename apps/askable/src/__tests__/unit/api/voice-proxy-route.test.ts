import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { POST } from '../../../app/api/voice/proxy/route';
import { checkQuota, incrementQuota } from '../../../lib/redis';
import {
  getAgentConfigBySiteId,
  getResolvedVoiceName,
  validateOrigin,
} from '../../../lib/db/agentConfig';
import { buildVoiceSessionSystemPrompt } from '../../../lib/user-section/build-voice-session-prompt';
import { generateWebSocketToken } from '../../../lib/jwt';
import { storeSession } from '../../../lib/websocket/session-storage';

vi.mock('@/lib/redis', () => ({
  checkQuota: vi.fn(),
  incrementQuota: vi.fn(),
  default: {
    set: vi.fn(),
  },
}));

vi.mock('@/lib/db/agentConfig', () => ({
  getAgentConfigBySiteId: vi.fn(),
  getResolvedVoiceName: vi.fn(() => 'voice-1'),
  validateOrigin: vi.fn(),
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
        if (key === 'origin') {
          return origin;
        }
        if (key === 'host') {
          return 'example.com';
        }
        return null;
      },
    },
    json: async () => body,
  } as any;
}

describe('POST /api/voice/proxy', () => {
  const checkQuotaMock = checkQuota as unknown as ReturnType<typeof vi.fn>;
  const incrementQuotaMock = incrementQuota as unknown as ReturnType<typeof vi.fn>;
  const getAgentConfigMock = getAgentConfigBySiteId as unknown as ReturnType<typeof vi.fn>;
  const validateOriginMock = validateOrigin as unknown as ReturnType<typeof vi.fn>;
  const getResolvedVoiceNameMock = getResolvedVoiceName as unknown as ReturnType<typeof vi.fn>;
  const buildVoiceSessionSystemPromptMock = buildVoiceSessionSystemPrompt as unknown as ReturnType<
    typeof vi.fn
  >;
  const generateWebSocketTokenMock = generateWebSocketToken as unknown as ReturnType<
    typeof vi.fn
  >;
  const storeSessionMock = storeSession as unknown as ReturnType<typeof vi.fn>;

  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = {
      ...originalEnv,
      NODE_ENV: 'test',
      GOOGLE_GENERATIVE_AI_API_KEY: 'test-api-key',
    };

    getAgentConfigMock.mockResolvedValue({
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
    incrementQuotaMock.mockResolvedValue(undefined);
    buildVoiceSessionSystemPromptMock.mockResolvedValue('ENHANCED_PROMPT');
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('returns 400 when siteId is missing', async () => {
    const req = buildRequest({ fingerprint: 'fp-1' });
    const res = await POST(req);
    const data = await res.json();
    expect(res.status).toBe(400);
    expect(data.error).toBe('siteId is required');
  });

  it('returns 400 when fingerprint is missing', async () => {
    const req = buildRequest({ siteId: 'site-1' });
    const res = await POST(req);
    const data = await res.json();
    expect(res.status).toBe(400);
    expect(data.error).toBe('fingerprint is required');
  });

  it('returns 400 when Origin header is missing', async () => {
    const req = buildRequest({ siteId: 'site-1', fingerprint: 'fp-1' }, null);
    const res = await POST(req);
    const data = await res.json();
    expect(res.status).toBe(400);
    expect(data.error).toBe('Origin header is required');
  });

  it('returns 404 when agent is not found', async () => {
    getAgentConfigMock.mockResolvedValueOnce(null);
    const req = buildRequest({ siteId: 'missing', fingerprint: 'fp-1' });
    const res = await POST(req);
    const data = await res.json();
    expect(res.status).toBe(404);
    expect(data.error).toBe('Agent not found or inactive');
  });

  it('returns 403 when origin is not allowed', async () => {
    validateOriginMock.mockReturnValueOnce(false);
    const req = buildRequest({ siteId: 'site-1', fingerprint: 'fp-1' });
    const res = await POST(req);
    const data = await res.json();
    expect(res.status).toBe(403);
    expect(data.error).toBe('Origin not allowed');
  });

  it('returns 429 when quota exceeded', async () => {
    process.env.ASKABLE_WIDGET_BYPASS_QUOTA = 'false';
    (process.env as any).NODE_ENV = 'production';
    checkQuotaMock.mockResolvedValueOnce(false);

    const req = buildRequest({ siteId: 'site-1', fingerprint: 'fp-1' });
    const res = await POST(req);
    const data = await res.json();
    expect(res.status).toBe(429);
    expect(data.error).toContain('Daily quota exceeded');
  });

  it('returns 500 when API key missing', async () => {
    delete process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    const req = buildRequest({ siteId: 'site-1', fingerprint: 'fp-1' });
    const res = await POST(req);
    const data = await res.json();
    expect(res.status).toBe(500);
    expect(data.error).toContain('API key not set');
  });

  it('happy path: returns 200 with wsUrl/sessionId/token', async () => {
    const req = buildRequest({
      siteId: 'site-1',
      fingerprint: 'fp-1',
      language: 'en',
      formFields: [{ name: 'email', label: 'Email', required: true }],
    });
    const res = await POST(req);
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(buildVoiceSessionSystemPromptMock).toHaveBeenCalled();
    expect(getResolvedVoiceNameMock).toHaveBeenCalled();
    expect(generateWebSocketTokenMock).toHaveBeenCalled();
    expect(storeSessionMock).toHaveBeenCalled();
    expect(data).toEqual(
      expect.objectContaining({
        wsUrl: expect.stringContaining('ws'),
        sessionId: expect.any(String),
        token: 'jwt-token',
        model: expect.stringContaining('models/'),
      }),
    );
  });

  it('TC-A-02: stores models/${ASKABLE_NATIVE_AUDIO_MODEL_ID} in session payload', async () => {
    process.env.ASKABLE_NATIVE_AUDIO_MODEL_ID = 'gemini-test-native-model';
    vi.resetModules();
    const { POST: postWithOverride } = await import('../../../app/api/voice/proxy/route');

    const req = buildRequest({ siteId: 'site-1', fingerprint: 'fp-1', language: 'en' });
    const res = await postWithOverride(req);
    expect(res.status).toBe(200);

    expect(storeSessionMock).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        model: 'models/gemini-test-native-model',
      }),
    );
  });
});

