import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const mockSession = {
  userId: 'user-1',
  email: 'owner@example.com',
  tenantId: 'gentic-user-1',
  role: 'admin',
};

vi.mock('@/lib/gentic/admin/route-auth', () => ({
  requireGenticAdminSession: vi.fn(async () => mockSession),
  isGenticAuthFailure: (value: unknown) => value instanceof Response,
}));

describe('gentic admin session replay route (P5-U04)', () => {
  const originalEnv = { ...process.env };
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = {
      ...originalEnv,
      ASKABLE_INTERNAL_SERVICE_TOKEN: 'test-internal-token',
      ASKABLE_BASE_URL: 'http://askable.test',
    };
    fetchMock.mockResolvedValue(
      Response.json({
        sessionId: 'sess_replay_1',
        events: [{ type: 'text_delta', turnId: 'turn_1' }],
      }),
    );
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  function buildRequest(sessionId: string, query = '') {
    const suffix = query ? `?${query}` : '';
    return new NextRequest(
      `http://localhost/api/gentic/admin/sessions/${encodeURIComponent(sessionId)}/replay${suffix}`,
      {
        method: 'GET',
        headers: { Authorization: 'Bearer test-token' },
      },
    );
  }

  it('returns 401 when admin session is missing', async () => {
    const { requireGenticAdminSession } = await import('@/lib/gentic/admin/route-auth');
    vi.mocked(requireGenticAdminSession).mockResolvedValueOnce(
      NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 }),
    );

    const { GET } = await import('@/app/api/gentic/admin/sessions/[sessionId]/replay/route');
    const response = await GET(buildRequest('sess_replay_1'), {
      params: Promise.resolve({ sessionId: 'sess_replay_1' }),
    });

    expect(response.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('returns 503 when internal service token is not configured', async () => {
    delete process.env.ASKABLE_INTERNAL_SERVICE_TOKEN;
    vi.resetModules();

    const { GET } = await import('@/app/api/gentic/admin/sessions/[sessionId]/replay/route');
    const response = await GET(buildRequest('sess_replay_1'), {
      params: Promise.resolve({ sessionId: 'sess_replay_1' }),
    });

    expect(response.status).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('proxies replay request to Askable with internal headers', async () => {
    const { GET } = await import('@/app/api/gentic/admin/sessions/[sessionId]/replay/route');
    const response = await GET(buildRequest('sess_replay_1', 'agentId=agent-1'), {
      params: Promise.resolve({ sessionId: 'sess_replay_1' }),
    });

    expect(response.status).toBe(200);
    const json = await response.json();
    expect(json).toMatchObject({
      sessionId: 'sess_replay_1',
      events: expect.any(Array),
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(
      'http://askable.test/api/askable/admin/sessions/sess_replay_1/replay?agentId=agent-1',
    );
    expect(init.headers).toMatchObject({
      'X-Askable-Internal-Token': 'test-internal-token',
      'X-Askable-Dashboard-Tenant-Id': 'gentic-user-1',
    });
  });
});
