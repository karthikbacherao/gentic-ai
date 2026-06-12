import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const mockFindMany = vi.fn();
const mockAssertAccess = vi.fn();

vi.mock('@repo/database', () => ({
  default: {
    askbAgent: {
      findMany: (...args: unknown[]) => mockFindMany(...args),
    },
  },
}));

vi.mock('@/lib/integrations/admin-session', () => ({
  resolveAdminSession: vi.fn(),
}));

vi.mock('@/lib/admin/tenant-registry', () => ({
  isAskableTenantId: (tenantId: string) => tenantId.startsWith('askable-'),
  assertUserMayAccessTenant: (...args: unknown[]) => mockAssertAccess(...args),
}));

import { resolveAdminSession } from '@/lib/integrations/admin-session';
import { GET } from '@/app/api/askable/admin/agents/route';

describe('GET /api/askable/admin/agents', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAssertAccess.mockResolvedValue(undefined);
    mockFindMany.mockResolvedValue([
      { id: 'gentic', name: 'Gentic', tenantId: 'askable-user-1' },
    ]);
  });

  it('lists all agents in an askable workspace tenant', async () => {
    vi.mocked(resolveAdminSession).mockResolvedValue({
      userId: 'user-1',
      email: 'owner@example.com',
      tenantId: 'askable-other',
      role: 'admin',
    });

    const request = new NextRequest(
      'http://localhost/api/askable/admin/agents?tenantId=askable-user-1',
      { headers: { Authorization: 'Bearer test-token' } },
    );

    const response = await GET(request);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(mockAssertAccess).toHaveBeenCalledWith(
      'askable-user-1',
      'user-1',
      'owner@example.com',
    );
    expect(mockFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { tenantId: 'askable-user-1' },
      }),
    );
    expect(body.agents).toHaveLength(1);
    expect(body.tenantId).toBe('askable-user-1');
  });

  it('returns 401 when session is missing', async () => {
    vi.mocked(resolveAdminSession).mockResolvedValue(null);

    const response = await GET(
      new NextRequest('http://localhost/api/askable/admin/agents'),
    );

    expect(response.status).toBe(401);
    expect(mockFindMany).not.toHaveBeenCalled();
  });
});
