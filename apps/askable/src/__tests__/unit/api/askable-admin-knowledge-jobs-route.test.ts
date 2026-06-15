/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 */

import { describe, expect, it, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

const mockSession = {
  userId: 'user-1',
  tenantId: 'tenant-1',
  email: 'ops@example.com',
};

const findMany = vi.fn();
const assertUserMayAccessTenant = vi.fn();

vi.mock('@/lib/integrations/admin-session', () => ({
  resolveAdminSession: vi.fn(() => Promise.resolve(mockSession)),
}));

vi.mock('@/lib/admin/tenant-registry', () => ({
  assertUserMayAccessTenant: (...args: unknown[]) => assertUserMayAccessTenant(...args),
}));

vi.mock('@repo/database', () => ({
  default: {
    askbIngestJob: {
      findMany: (...args: unknown[]) => findMany(...args),
    },
  },
}));

vi.mock('@repo/prisma-extension-redis', () => ({
  prismaUncachedArgs: (args: unknown) => args,
}));

describe('GET /api/askable/admin/knowledge/jobs', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    assertUserMayAccessTenant.mockResolvedValue(undefined);
    findMany.mockResolvedValue([
      {
        id: 'job-1',
        jobType: 'INGEST_SITE_CRAWL',
        status: 'COMPLETED',
        sourceDocument: {
          id: 'doc-1',
          ingestProcessorRuns: [
            { processorKey: 'graph-project', status: 'completed', completedAt: new Date() },
            { processorKey: 'quality-gate', status: 'completed', completedAt: new Date() },
          ],
        },
      },
    ]);
  });

  it('returns jobs with post-ingest processor runs (P1X-3c)', async () => {
    const { GET } = await import('@/app/api/askable/admin/knowledge/jobs/route');
    const res = await GET(new NextRequest('http://localhost/api/askable/admin/knowledge/jobs'));
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.success).toBe(true);
    expect(json.jobs[0].sourceDocument.ingestProcessorRuns).toHaveLength(2);
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        select: expect.objectContaining({
          sourceDocument: expect.objectContaining({
            select: expect.objectContaining({
              ingestProcessorRuns: expect.anything(),
            }),
          }),
        }),
      }),
    );
  });

  it('returns 403 when tenant access is denied', async () => {
    assertUserMayAccessTenant.mockRejectedValue(new Error('forbidden'));
    const { GET } = await import('@/app/api/askable/admin/knowledge/jobs/route');
    const res = await GET(
      new NextRequest('http://localhost/api/askable/admin/knowledge/jobs?tenantId=other-tenant'),
    );
    expect(res.status).toBe(403);
  });
});
