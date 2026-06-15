/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 */

import { describe, expect, it } from 'vitest';
import { computeNextCronRunAt } from '@/lib/schedules/task-schedule-cron';
import { validateCreateTaskScheduleInput } from '@/lib/schedules/task-schedule-service';
import { buildTaskScheduleIdempotencyKey } from '@/lib/schedules/task-schedule-idempotency';

describe('task-schedule-cron', () => {
  it('computes next cron run in UTC', () => {
    const from = new Date('2026-06-11T08:00:00.000Z');
    const next = computeNextCronRunAt('0 9 * * *', 'UTC', from);
    expect(next).not.toBeNull();
    expect(next!.getUTCHours()).toBe(9);
  });
});

describe('task-schedule-idempotency', () => {
  it('builds stable idempotency keys', () => {
    expect(buildTaskScheduleIdempotencyKey('sch_1', '2026-06-11T09')).toBe(
      'askb-schedule:sch_1:2026-06-11T09',
    );
  });
});

describe('validateCreateTaskScheduleInput', () => {
  it('requires runAt for ONCE schedules', () => {
    expect(
      validateCreateTaskScheduleInput({
        tenantId: 't1',
        workflowDefinitionKey: 'tenant.lead',
        workflowDefinitionVersion: '1.0.0',
        scheduleKind: 'ONCE',
      }),
    ).toMatch(/runAt/);
  });

  it('requires cronExpression for CRON schedules', () => {
    expect(
      validateCreateTaskScheduleInput({
        tenantId: 't1',
        workflowDefinitionKey: 'tenant.lead',
        workflowDefinitionVersion: '1.0.0',
        scheduleKind: 'CRON',
      }),
    ).toMatch(/cronExpression/);
  });

  it('accepts future ONCE schedule', () => {
    expect(
      validateCreateTaskScheduleInput({
        tenantId: 't1',
        workflowDefinitionKey: 'tenant.lead',
        workflowDefinitionVersion: '1.0.0',
        scheduleKind: 'ONCE',
        runAt: new Date(Date.now() + 60_000),
      }),
    ).toBeNull();
  });
});
