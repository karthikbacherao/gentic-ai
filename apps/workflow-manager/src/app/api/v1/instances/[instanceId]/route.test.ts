import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const authMocks = vi.hoisted(() => ({
  assertCanRead: vi.fn(() => null as NextResponse | null),
  assertMutatingTenantIdAllowed: vi.fn(() => null as NextResponse | null),
}));

vi.mock('@/lib/api-auth', () => ({
  assertCanRead: authMocks.assertCanRead,
  assertMutatingTenantIdAllowed: authMocks.assertMutatingTenantIdAllowed,
}));

const prismaMock = vi.hoisted(() => ({
  askableWmInstance: {
    findFirst: vi.fn(),
  },
}));

vi.mock('@repo/database', () => ({
  default: prismaMock,
}));

import { GET } from './route';

function getRequest(instanceId: string, query: string) {
  return new NextRequest(`http://localhost/api/v1/instances/${instanceId}${query}`);
}

describe('GET /api/v1/instances/[instanceId]', () => {
  beforeEach(() => {
    authMocks.assertCanRead.mockReset().mockReturnValue(null);
    authMocks.assertMutatingTenantIdAllowed.mockReset().mockReturnValue(null);
    prismaMock.askableWmInstance.findFirst.mockReset();
  });

  it('returns 400 when tenantId query is missing', async () => {
    const res = await GET(getRequest('i1', ''), { params: Promise.resolve({ instanceId: 'i1' }) });
    expect(res.status).toBe(400);
  });

  it('returns 404 when instance not found for tenant', async () => {
    prismaMock.askableWmInstance.findFirst.mockResolvedValue(null);
    const res = await GET(getRequest('i1', '?tenantId=t1'), {
      params: Promise.resolve({ instanceId: 'i1' }),
    });
    expect(res.status).toBe(404);
  });

  it('returns instance with transitions', async () => {
    prismaMock.askableWmInstance.findFirst.mockResolvedValue({
      id: 'i1',
      tenantId: 't1',
      status: 'RUNNING',
      definitionKey: 'k',
      definitionVersion: 'v1',
      currentStepId: 's1',
      correlationId: 'c1',
      transitions: [{ id: 'tr1', seq: 0, type: 'STEP_ENQUEUED', stepId: 's1' }],
    });
    const res = await GET(getRequest('i1', '?tenantId=t1&transitionLimit=10'), {
      params: Promise.resolve({ instanceId: 'i1' }),
    });
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      instance: { id: string; transitions: unknown[] };
      correlationId: string;
    };
    expect(json.instance.id).toBe('i1');
    expect(json.instance.transitions).toHaveLength(1);
    expect(json.correlationId).toBeDefined();
  });

  it('returns 403 when tenant allowlist rejects get', async () => {
    authMocks.assertMutatingTenantIdAllowed.mockReturnValue(
      NextResponse.json({ error: 'tenant_not_allowed' }, { status: 403 }),
    );
    const res = await GET(getRequest('i1', '?tenantId=bad'), {
      params: Promise.resolve({ instanceId: 'i1' }),
    });
    expect(res.status).toBe(403);
    expect(prismaMock.askableWmInstance.findFirst).not.toHaveBeenCalled();
  });
});
