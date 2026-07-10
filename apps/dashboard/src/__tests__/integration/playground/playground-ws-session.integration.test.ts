/**
 * Integration tests — dashboard playground ws-session BFF (P4-I01).
 */

import { beforeEach, describe, expect, it, vi, afterEach } from 'vitest';
import { NextRequest } from 'next/server';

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

vi.mock('@repo/database', () => ({
  default: {
    askbAgent: {
      findFirst: vi.fn(async ({ where }: { where: { id: string; tenantId: string } }) =>
        where.id === 'agent-1' && where.tenantId === 'gentic-user-1'
          ? { id: 'agent-1', status: 'active' }
          : null,
      ),
    },
  },
}));

describe('dashboard playground ws-session BFF integration (P4-I01)', () => {
  const originalEnv = { ...process.env };
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = {
      ...originalEnv,
      ASKABLE_INTERNAL_SERVICE_TOKEN: 'integration-token',
      ASKABLE_BASE_URL: 'http://askable.integration.test',
    };
    fetchMock.mockResolvedValue(
      Response.json({
        wsUrl:
          'ws://askable.integration.test/api/voice/ws?sessionId=session_integration_1&protocol=website&token=jwt',
        sessionId: 'session_integration_1',
        qualifier: 'live-api-multimodal',
        mode: 'live-api-text',
        widgetType: 'askable-ws-multi',
      }),
    );
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it('P4-I01: mints session via Askable upstream and returns connectable wsUrl', async () => {
    const { POST } = await import('@/app/api/gentic/admin/playground/ws-session/route');
    const response = await POST(
      new NextRequest('http://dashboard.test/api/gentic/admin/playground/ws-session', {
        method: 'POST',
        headers: {
          Authorization: 'Bearer operator-token',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          siteId: 'agent-1',
          fingerprint: 'integration_fp',
          playground: { mode: 'live-api-text' },
        }),
      }),
    );

    expect(response.status).toBe(200);
    const json = await response.json();
    expect(json.sessionId).toBe('session_integration_1');
    expect(json.wsUrl).toContain('sessionId=session_integration_1');
    expect(json.qualifier).toBe('live-api-multimodal');

    expect(fetchMock).toHaveBeenCalledWith(
      'http://askable.integration.test/api/playground/ws-session',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          'X-Askable-Internal-Token': 'integration-token',
          'X-Askable-Session-Source': 'dashboard',
        }),
      }),
    );
  });

  it('P4-I01: surfaces upstream Askable errors', async () => {
    fetchMock.mockResolvedValueOnce(
      Response.json({ error: 'Agent not found or inactive' }, { status: 404 }),
    );

    const { POST } = await import('@/app/api/gentic/admin/playground/ws-session/route');
    const response = await POST(
      new NextRequest('http://dashboard.test/api/gentic/admin/playground/ws-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          siteId: 'agent-1',
          fingerprint: 'integration_fp',
        }),
      }),
    );

    expect(response.status).toBe(404);
    const json = await response.json();
    expect(json.error).toBe('Agent not found or inactive');
  });
});
