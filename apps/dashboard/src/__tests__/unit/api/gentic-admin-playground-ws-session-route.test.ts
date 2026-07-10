import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const mockSession = {
  userId: 'user-1',
  email: 'owner@example.com',
  tenantId: 'gentic-user-1',
  role: 'admin',
};

const mockFindFirst = vi.fn();

vi.mock('@/lib/gentic/admin/route-auth', () => ({
  requireGenticAdminSession: vi.fn(async () => mockSession),
  isGenticAuthFailure: (value: unknown) => value instanceof Response,
}));

vi.mock('@repo/database', () => ({
  default: {
    askbAgent: {
      findFirst: (...args: unknown[]) => mockFindFirst(...args),
    },
  },
}));

describe('gentic admin playground ws-session route (P4-U01..U03)', () => {
  const originalEnv = { ...process.env };
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = {
      ...originalEnv,
      ASKABLE_INTERNAL_SERVICE_TOKEN: 'test-internal-token',
      ASKABLE_BASE_URL: 'http://askable.test',
    };
    mockFindFirst.mockResolvedValue({ id: 'agent-1', status: 'active' });
    fetchMock.mockResolvedValue(
      Response.json({
        wsUrl: 'ws://askable.test/api/voice/ws?sessionId=s1',
        sessionId: 's1',
        qualifier: 'live-api-multimodal',
        mode: 'live-api-text',
        widgetType: 'askable-ws-multi',
        language: 'en',
        model: 'models/gemini-3.1-flash-live-preview',
      }),
    );
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  function buildRequest(body: Record<string, unknown>) {
    return new NextRequest('http://localhost/api/gentic/admin/playground/ws-session', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer test-token',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
  }

  it('P4-U01: returns 401 when admin session is missing', async () => {
    const { requireGenticAdminSession } = await import('@/lib/gentic/admin/route-auth');
    vi.mocked(requireGenticAdminSession).mockResolvedValueOnce(
      NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 }),
    );

    const { POST } = await import('@/app/api/gentic/admin/playground/ws-session/route');
    const response = await POST(
      buildRequest({ siteId: 'agent-1', fingerprint: 'dash_fp_1' }),
    );

    expect(response.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('P4-U02: returns ws session payload without system prompt', async () => {
    const { POST } = await import('@/app/api/gentic/admin/playground/ws-session/route');
    const response = await POST(
      buildRequest({
        siteId: 'agent-1',
        fingerprint: 'dash_fp_1',
        playground: { mode: 'live-api-text' },
      }),
    );

    expect(response.status).toBe(200);
    const json = await response.json();
    expect(json).toMatchObject({
      wsUrl: expect.stringContaining('sessionId=s1'),
      sessionId: 's1',
      qualifier: 'live-api-multimodal',
      widgetType: 'askable-ws-multi',
      mode: 'live-api-text',
    });
    expect(json.systemPrompt).toBeUndefined();
    expect(json.token).toBeUndefined();
  });

  it('P4-U03: scopes agent lookup to tenantId from admin session', async () => {
    const { POST } = await import('@/app/api/gentic/admin/playground/ws-session/route');
    await POST(buildRequest({ siteId: 'agent-1', fingerprint: 'dash_fp_1' }));

    expect(mockFindFirst).toHaveBeenCalledWith({
      where: { id: 'agent-1', tenantId: 'gentic-user-1' },
      select: { id: true, status: true },
    });
  });

  it('P4-U03: returns 404 for agent outside tenant', async () => {
    mockFindFirst.mockResolvedValueOnce(null);

    const { POST } = await import('@/app/api/gentic/admin/playground/ws-session/route');
    const response = await POST(
      buildRequest({ siteId: 'missing-agent', fingerprint: 'dash_fp_1' }),
    );

    expect(response.status).toBe(404);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('returns 503 when internal service token is not configured', async () => {
    delete process.env.ASKABLE_INTERNAL_SERVICE_TOKEN;
    vi.resetModules();

    const { POST } = await import('@/app/api/gentic/admin/playground/ws-session/route');
    const response = await POST(
      buildRequest({ siteId: 'agent-1', fingerprint: 'dash_fp_1' }),
    );

    expect(response.status).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('returns 400 for invalid session body', async () => {
    const { POST } = await import('@/app/api/gentic/admin/playground/ws-session/route');
    const response = await POST(buildRequest({ siteId: '', fingerprint: '' }));

    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('proxies multimodal playground body to Askable with internal headers', async () => {
    const { POST } = await import('@/app/api/gentic/admin/playground/ws-session/route');
    await POST(
      buildRequest({
        siteId: 'agent-1',
        fingerprint: 'dash_fp_1',
        language: 'en-IN',
        playground: { layout: 'panel' },
      }),
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://askable.test/api/playground/ws-session');
    expect(init.headers).toMatchObject({
      'Content-Type': 'application/json',
      'X-Askable-Internal-Token': 'test-internal-token',
      'X-Askable-Session-Source': 'dashboard',
      'X-Askable-Dashboard-Tenant-Id': 'gentic-user-1',
    });

    const upstreamBody = JSON.parse(String(init.body));
    expect(upstreamBody).toMatchObject({
      siteId: 'agent-1',
      fingerprint: 'dash_fp_1',
      language: 'en-IN',
      playground: {
        widgetType: 'askable-ws-multi',
        mode: 'live-api-text',
        layout: 'panel',
      },
    });
  });
});
