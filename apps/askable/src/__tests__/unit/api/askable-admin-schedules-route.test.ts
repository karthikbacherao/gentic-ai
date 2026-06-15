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

const listTaskSchedules = vi.fn();
const createTaskSchedule = vi.fn();

vi.mock('@/lib/integrations/admin-session', () => ({
  resolveAdminSession: vi.fn(() => Promise.resolve(mockSession)),
}));

vi.mock('@/lib/schedules/task-schedule-service', () => ({
  listTaskSchedules,
  createTaskSchedule,
}));

vi.mock('@/lib/admin/service-urls', () => ({
  workflowManagerInstanceDashboardUrl: vi.fn((id: string) => `http://wm.test/instances/${id}`),
}));

describe('/api/askable/admin/schedules', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('GET returns tenant schedules with dashboard URLs', async () => {
    listTaskSchedules.mockResolvedValue([
      {
        id: 'sch-1',
        tenantId: 'tenant-1',
        workflowDefinitionKey: 'tenant.lead',
        workflowDefinitionVersion: '1.0.0',
        scheduleKind: 'ONCE',
        status: 'COMPLETED',
        lastRunInstanceId: 'inst-1',
        createdAt: new Date(),
        updatedAt: new Date(),
        timeZone: 'UTC',
      },
    ]);

    const { GET } = await import('@/app/api/askable/admin/schedules/route');
    const res = await GET(new NextRequest('http://localhost/api/askable/admin/schedules?status=ACTIVE'));
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.success).toBe(true);
    expect(json.schedules[0].dashboardUrl).toBe('http://wm.test/instances/inst-1');
    expect(listTaskSchedules).toHaveBeenCalledWith({
      tenantId: 'tenant-1',
      agentId: undefined,
      status: 'ACTIVE',
    });
  });

  it('POST creates schedule for tenant', async () => {
    createTaskSchedule.mockResolvedValue({
      id: 'sch-new',
      status: 'ACTIVE',
      nextRunAt: new Date('2026-06-20T10:00:00.000Z'),
    });

    const { POST } = await import('@/app/api/askable/admin/schedules/route');
    const res = await POST(
      new NextRequest('http://localhost/api/askable/admin/schedules', {
        method: 'POST',
        body: JSON.stringify({
          workflowDefinitionKey: 'tenant.lead',
          workflowDefinitionVersion: '1.0.0',
          scheduleKind: 'ONCE',
          runAt: '2026-06-20T10:00:00.000Z',
          taskDescription: 'Follow up',
        }),
      }),
    );
    const json = await res.json();

    expect(res.status).toBe(201);
    expect(json.success).toBe(true);
    expect(json.schedule.id).toBe('sch-new');
    expect(createTaskSchedule).toHaveBeenCalledWith(
      expect.objectContaining({
        tenantId: 'tenant-1',
        userId: 'user-1',
        workflowDefinitionKey: 'tenant.lead',
        scheduleKind: 'ONCE',
      }),
    );
  });

  it('POST returns 422 when service rejects input', async () => {
    createTaskSchedule.mockRejectedValue(new Error('runAt must be in the future'));

    const { POST } = await import('@/app/api/askable/admin/schedules/route');
    const res = await POST(
      new NextRequest('http://localhost/api/askable/admin/schedules', {
        method: 'POST',
        body: JSON.stringify({
          workflowDefinitionKey: 'tenant.lead',
          workflowDefinitionVersion: '1.0.0',
          scheduleKind: 'ONCE',
          runAt: '2026-06-20T10:00:00.000Z',
        }),
      }),
    );
    const json = await res.json();

    expect(res.status).toBe(422);
    expect(json.success).toBe(false);
    expect(json.error).toMatch(/future/i);
  });
});
