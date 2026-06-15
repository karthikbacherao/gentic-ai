/**
 * Wave 3 schedule persistence + tick (P1X-1).
 *
 * Requires `WAVE3_SCHEDULES_INTEGRATION=1` and `DATABASE_URL`. Skipped in default CI.
 */
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import prisma from '@repo/database';
import {
  cancelTaskSchedule,
  createTaskSchedule,
  listTaskSchedules,
  tickTaskSchedules,
} from '@/lib/schedules/task-schedule-service';

const run =
  process.env.WAVE3_SCHEDULES_INTEGRATION === '1' && Boolean(process.env.DATABASE_URL?.trim());

const wmMocks = vi.hoisted(() => ({
  startWorkflowInstance: vi.fn(),
}));

vi.mock('@/lib/workflow/workflow-manager-client', () => ({
  startWorkflowInstance: wmMocks.startWorkflowInstance,
  listTenantWorkflowDefinitions: vi.fn(async () => []),
  getWorkflowInstanceStatus: vi.fn(),
}));

describe.skipIf(!run)('Wave 3 schedules (integration)', () => {
  const suffix = randomUUID().replace(/-/g, '').slice(0, 12);
  const tenantId = `wave3_sch_${suffix}`;
  const scheduleIds: string[] = [];

  beforeAll(() => {
    process.env.PRISMA_REDIS_CACHE = 'false';
    wmMocks.startWorkflowInstance.mockResolvedValue({
      ok: true,
      instanceId: `inst-${suffix}`,
      dashboardUrl: null,
    });
  });

  afterAll(async () => {
    if (scheduleIds.length > 0) {
      await prisma.askbTaskSchedule.deleteMany({ where: { id: { in: scheduleIds } } });
    }
  });

  it('creates, lists, cancels, and ticks a due ONCE schedule', async () => {
    const runAt = new Date(Date.now() + 2_000);

    const created = await createTaskSchedule({
      tenantId,
      userId: 'int-user',
      agentId: 'agent-int',
      workflowDefinitionKey: 'tenant.lead-followup',
      workflowDefinitionVersion: '1.0.0',
      scheduleKind: 'ONCE',
      runAt,
      taskDescription: 'Integration test schedule',
      payloadJson: { source: 'wave3-integration' },
    });
    scheduleIds.push(created.id);

    const listed = await listTaskSchedules({ tenantId, status: 'ACTIVE' });
    expect(listed.some((s) => s.id === created.id)).toBe(true);

    const cancelled = await cancelTaskSchedule(tenantId, created.id);
    expect(cancelled?.status).toBe('CANCELLED');

    const dueAt = new Date(Date.now() + 5_000);
    const due = await createTaskSchedule({
      tenantId,
      workflowDefinitionKey: 'tenant.lead-followup',
      workflowDefinitionVersion: '1.0.0',
      scheduleKind: 'ONCE',
      runAt: dueAt,
      taskDescription: 'Due tick test',
    });
    scheduleIds.push(due.id);

    await prisma.askbTaskSchedule.update({
      where: { id: due.id },
      data: { nextRunAt: new Date(Date.now() - 1_000) },
    });

    const tick = await tickTaskSchedules(new Date());
    expect(tick.instanceIds).toContain(`inst-${suffix}`);

    const completed = await prisma.askbTaskSchedule.findUnique({ where: { id: due.id } });
    expect(completed?.status).toBe('COMPLETED');
    expect(completed?.lastRunInstanceId).toBe(`inst-${suffix}`);
  });

  it('POST internal tick route returns tick summary', async () => {
    process.env.INTEGRATION_WORKER_CRON_SECRET = 'wave3-tick-secret';

    const { POST } = await import('@/app/api/internal/schedules/tick/route');
    const res = await POST(
      new NextRequest('http://localhost/api/internal/schedules/tick', {
        method: 'POST',
        headers: {
          Authorization: 'Bearer wave3-tick-secret',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ tickAt: new Date().toISOString() }),
      }),
    );

    expect(res.status).toBe(200);
    const json = (await res.json()) as { success: boolean; data: { tickAt: string } };
    expect(json.success).toBe(true);
    expect(json.data.tickAt).toBeTruthy();

    delete process.env.INTEGRATION_WORKER_CRON_SECRET;
  });
});
