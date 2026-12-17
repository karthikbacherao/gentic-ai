import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { POST, OPTIONS, __testExports } from '../../../app/api/askable/widget-session/route';
import { checkQuota, incrementQuota } from '../../../lib/redis';
import { getAgentConfigBySiteId, validateOrigin } from '../../../lib/db/agentConfig';
import { buildVoiceSessionSystemPrompt } from '../../../lib/user-section/build-voice-session-prompt';

vi.mock('@/lib/redis', () => ({
  checkQuota: vi.fn(),
  incrementQuota: vi.fn(),
  default: {
    set: vi.fn(),
  },
}));

vi.mock('@/lib/db/agentConfig', () => ({
  getAgentConfigBySiteId: vi.fn(),
  validateOrigin: vi.fn(),
}));

vi.mock('@/lib/user-section/build-voice-session-prompt', () => ({
  buildVoiceSessionSystemPrompt: vi.fn(() => Promise.resolve('ENHANCED_PROMPT')),
}));

function buildRequest(body: unknown, origin: string | null = 'http://localhost:3000') {
  return {
    headers: {
      get: (name: string) => {
        const key = name.toLowerCase();
        if (key === 'origin') {
          return origin;
        }
        if (key === 'host') {
          return 'localhost:3000';
        }
        return null;
      },
    },
    json: async () => body,
  } as any;
}

describe('POST /api/askable/widget-session', () => {
  const checkQuotaMock = checkQuota as unknown as ReturnType<typeof vi.fn>;
  const incrementQuotaMock = incrementQuota as unknown as ReturnType<typeof vi.fn>;
  const getAgentConfigMock = getAgentConfigBySiteId as unknown as ReturnType<typeof vi.fn>;
  const validateOriginMock = validateOrigin as unknown as ReturnType<typeof vi.fn>;
  const buildVoiceSessionSystemPromptMock = buildVoiceSessionSystemPrompt as unknown as ReturnType<
    typeof vi.fn
  >;

  const originalEnv = { ...process.env };
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = {
      ...originalEnv,
      NODE_ENV: 'test',
      GOOGLE_GENERATIVE_AI_API_KEY: 'test-api-key',
      GCP_PROJECT_ID: 'project-123',
    };

    getAgentConfigMock.mockResolvedValue({
      systemPrompt: 'BASE_PROMPT',
      enableEcommerce: false,
      eCommerce: undefined,
      leadsQualConfig: undefined,
      preSalesConfig: undefined,
      allowedDomains: ['localhost'],
    });
    validateOriginMock.mockReturnValue(true);
    checkQuotaMock.mockResolvedValue(true);
    incrementQuotaMock.mockResolvedValue(undefined);
    buildVoiceSessionSystemPromptMock.mockResolvedValue('ENHANCED_PROMPT');

    // Default: Google authTokens:create succeeds. Individual tests override via vi.spyOn(global, 'fetch').
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ token: 'ephemeral-default', expiresIn: 300 }),
    }) as unknown as typeof fetch;
  });

  afterEach(() => {
    process.env = originalEnv;
    global.fetch = originalFetch!;
    vi.restoreAllMocks();
  });

  it('returns 400 when siteId is missing', async () => {
    const req = buildRequest({ fingerprint: 'fp-123' });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toBe('siteId is required');
  });

  it('returns 400 when fingerprint is missing', async () => {
    const req = buildRequest({ siteId: 'site-1' });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toBe('fingerprint is required');
  });

  it('returns 400 when Origin header is missing', async () => {
    const req = buildRequest({ siteId: 'site-1', fingerprint: 'fp-123' }, null);
    const res = await POST(req);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toBe('Origin header is required');
  });

  it('returns 404 when agent config is not found', async () => {
    getAgentConfigMock.mockResolvedValueOnce(null);

    const req = buildRequest({ siteId: 'missing-site', fingerprint: 'fp-123' });
    const res = await POST(req);

    expect(res.status).toBe(404);
    const data = await res.json();
    expect(data.error).toBe('Agent not found or inactive');
  });

  it('returns 403 when origin is not allowed', async () => {
    validateOriginMock.mockReturnValueOnce(false);

    const req = buildRequest({ siteId: 'site-1', fingerprint: 'fp-123' });
    const res = await POST(req);

    expect(res.status).toBe(403);
    const data = await res.json();
    expect(data.error).toBe('Origin not allowed');
  });

  it('returns 429 when quota is exceeded', async () => {
    process.env.ASKABLE_WIDGET_BYPASS_QUOTA = 'false';
    (process.env as any).NODE_ENV = 'production';
    checkQuotaMock.mockResolvedValueOnce(false);

    const req = buildRequest({
      siteId: 'site-1',
      fingerprint: 'fp-123',
      language: 'en',
    });
    const res = await POST(req);

    expect(checkQuotaMock).toHaveBeenCalled();
    expect(res.status).toBe(429);
    const data = await res.json();
    expect(data.error).toContain('Daily quota exceeded');
  });

  it('returns 500 when API key is not set', async () => {
    delete process.env.GOOGLE_GENERATIVE_AI_API_KEY;

    const req = buildRequest({
      siteId: 'site-1',
      fingerprint: 'fp-123',
      language: 'en',
    });
    const res = await POST(req);
    const data = await res.json();

    expect(res.status).toBe(500);
    expect(data.error).toContain('API key not set');
  });

  it('bypasses quota checks for local origins when env allows bypass', async () => {
    process.env.ASKABLE_WIDGET_BYPASS_QUOTA = 'true';

    const req = buildRequest({
      siteId: 'site-1',
      fingerprint: 'fp-local',
      language: 'en',
      bypassQuota: true,
    });

    const res = await POST(req);

    expect(res.status).toBe(200);
    expect(checkQuotaMock).not.toHaveBeenCalled();
    expect(incrementQuotaMock).not.toHaveBeenCalled();
  });

  it('creates ephemeral token with native-audio model in authTokens:create (TC-A-01)', async () => {
    process.env.GCP_PROJECT_ID = 'project-123';
    delete process.env.ASKABLE_NATIVE_AUDIO_MODEL_ID;
    delete process.env.NEXT_PUBLIC_ASKABLE_NATIVE_AUDIO_MODEL_ID;

    const fetchMock = vi.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: true,
      text: async () => JSON.stringify({ token: 'ephemeral-native', expiresIn: 300 }),
    } as any);

    vi.resetModules();
    const { POST: postNativeAudio } = await import('../../../app/api/askable/widget-session/route');

    const req = buildRequest({
      siteId: 'site-1',
      fingerprint: 'fp-native',
      language: 'en',
      mode: 'native-audio',
    });

    const res = await postNativeAudio(req);
    expect(res.status).toBe(200);

    expect(fetchMock).toHaveBeenCalled();
    const [, fetchInit] = fetchMock.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(String(fetchInit.body));
    expect(body.config.liveConnectConstraints.model).toBe(
      'models/gemini-3.1-flash-live-preview',
    );
  });

  it('creates ephemeral token when projectId is set and Google API returns token', async () => {
    process.env.GCP_PROJECT_ID = 'project-123';
    const fetchMock = vi
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
        text: async () => JSON.stringify({ token: 'ephemeral-token', expiresIn: 450 }),
      } as any);

    const req = buildRequest({
      siteId: 'site-1',
      fingerprint: 'fp-ephemeral',
      language: 'en',
      mode: 'live',
    });

    const res = await POST(req);
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(fetchMock).toHaveBeenCalled();
    expect(data.token).toBe('ephemeral-token');
    expect(data.expiresIn).toBe(450);
    expect(data.systemPrompt).toBeUndefined();
  });

  it('fails closed (503) and never returns the API key when ephemeral token creation fails (T12)', async () => {
    process.env.GCP_PROJECT_ID = 'project-123';
    const fetchMock = vi
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Error',
        text: async () => 'server error',
      } as any);

    const req = buildRequest({
      siteId: 'site-1',
      fingerprint: 'fp-fallback',
      language: 'en',
      mode: 'live',
    });

    const res = await POST(req);
    const raw = await res.text();

    expect(res.status).toBe(503);
    expect(fetchMock).toHaveBeenCalled();
    expect(raw).not.toContain('test-api-key');
    expect(JSON.parse(raw).token).toBeUndefined();
  });

  it('fails closed (503) when GCP_PROJECT_ID is not configured instead of returning the API key (T12)', async () => {
    process.env.GCP_PROJECT_ID = '';
    const fetchMock = vi.spyOn(global, 'fetch');

    const req = buildRequest({
      siteId: 'site-1',
      fingerprint: 'fp-no-project',
      language: 'en',
      mode: 'live',
    });

    const res = await POST(req);
    const raw = await res.text();

    expect(res.status).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(raw).not.toContain('test-api-key');
  });

  it('prefers presalesContext over sqlContext when both are provided', async () => {
    const req = buildRequest({
      siteId: 'site-1',
      fingerprint: 'fp-presales',
      language: 'en',
      mode: 'live',
      presalesContext: 'PRESALES_CONTEXT',
      sqlContext: 'SQL_CONTEXT_SHOULD_BE_IGNORED',
    });

    await POST(req);

    expect(buildVoiceSessionSystemPromptMock).toHaveBeenCalledWith(
      expect.objectContaining({
        siteId: 'site-1',
        presalesContext: 'PRESALES_CONTEXT',
      }),
    );
  });

  it('uses sqlContext when presalesContext is not provided', async () => {
    const req = buildRequest({
      siteId: 'site-1',
      fingerprint: 'fp-sql',
      language: 'en',
      mode: 'live',
      sqlContext: 'ONLY_SQL_CONTEXT',
    });

    await POST(req);

    expect(buildVoiceSessionSystemPromptMock).toHaveBeenCalledWith(
      expect.objectContaining({
        siteId: 'site-1',
        presalesContext: 'ONLY_SQL_CONTEXT',
      }),
    );
  });

  it('happy path: returns 200 with token or systemPrompt', async () => {
    const req = buildRequest({
      siteId: 'site-1',
      fingerprint: 'fp-123',
      language: 'en',
      mode: 'live',
    });

    const res = await POST(req);
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(buildVoiceSessionSystemPromptMock).toHaveBeenCalled();
    expect(data).toHaveProperty('token');
  });
});

describe('OPTIONS /api/askable/widget-session', () => {
  it('returns CORS headers with origin when provided', async () => {
    const req = {
      headers: {
        get: (name: string) =>
          name.toLowerCase() === 'origin' ? 'https://example.com' : null,
      },
    } as any;

    const res = await OPTIONS(req);

    expect(res.status).toBe(200);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe(
      'https://example.com',
    );
    expect(res.headers.get('Access-Control-Allow-Methods')).toContain('POST');
  });

  it('uses wildcard origin when Origin header is missing', async () => {
    const req = {
      headers: {
        get: () => null,
      },
    } as any;

    const res = await OPTIONS(req);

    expect(res.status).toBe(200);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('*');
  });
});

describe('__testExports helpers for widget-session route', () => {
  it('getRealTimeDetails formats date and time correctly', () => {
    const fixed = new Date('2025-03-01T10:15:30.000Z');
    const text = __testExports.getRealTimeDetails(fixed);

    expect(text).toContain('Current date (local, YYYY-MM-DD): 2025-03-01');
    expect(text).toContain('ISO 8601 (UTC): 2025-03-01T10:15:30.000Z');
    expect(text).toContain('Day of week:');
  });

  it('getLanguageInstructions returns different instructions per language', () => {
    const hi = __testExports.getLanguageInstructions('hi');
    const ta = __testExports.getLanguageInstructions('ta');
    const fallback = __testExports.getLanguageInstructions('xx');

    expect(hi).toContain('Speak in Hindi');
    expect(ta).toContain('Speak in Tamil');
    expect(fallback).toContain('Speak in English (US)');
  });

  it('getLiveLanguageCode maps known and generic codes', () => {
    expect(__testExports.getLiveLanguageCode('en')).toBe('en-US');
    expect(__testExports.getLiveLanguageCode('hi')).toBe('hi-IN');
    expect(__testExports.getLiveLanguageCode('es')).toBe('es-ES');
    expect(__testExports.getLiveLanguageCode('es-mx')).toBe('es-MX');
    expect(__testExports.getLiveLanguageCode('unknown')).toBe('en-US');
  });

  it('_buildFullSystemPromptLegacy builds sections with ecommerce and leads config', () => {
    const prompt = __testExports._buildFullSystemPromptLegacy(
      'AGENT_PROMPT',
      'en',
      { shopifyUrl: 'https://shop.example.com', enableSearchProducts: true, enableAddToCart: true, enableBeginCheckout: true },
      {
        qualifyingQuestions: ['What do you sell?', 'Budget?'],
        minAnswers: 1,
        guidelines: 'Consider lead qualified if they have a clear budget and need.',
      },
    );

    expect(prompt).toContain('[SYSTEM_SECTION]');
    expect(prompt).toContain('[REAL_TIME_DETAILS]');
    expect(prompt).toContain('[AGENT_CONTEXT]');
    expect(prompt).toContain('[LANGUAGE_INSTRUCTIONS]');
    expect(prompt).toContain('[E_COMMERCE_CAPABILITIES]');
    expect(prompt).toContain('[LEADS_QUAL]');
    expect(prompt).toContain('AGENT_PROMPT');
  });
});

