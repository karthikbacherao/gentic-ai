/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module askable/schedules/task-schedule-service
 *
 * Wave 3 (P1X-1a–c): durable {@link AskbTaskSchedule} CRUD + DB scheduler tick.
 */

import prisma from '@repo/database';
import type { Prisma } from '@repo/database/client';
import { computeNextCronRunAt } from './task-schedule-cron';
import {
  buildTaskScheduleIdempotencyKey,
  schedulerTimeBucketUtc,
} from './task-schedule-idempotency';
import { startWorkflowInstance } from '@/lib/gentic/workflow/workflow-manager-client';

export type ScheduleKind = 'ONCE' | 'CRON';
export type TaskScheduleStatus = 'ACTIVE' | 'CANCELLED' | 'COMPLETED' | 'FAILED';

export type CreateTaskScheduleInput = {
  tenantId: string;
  userId?: string;
  agentId?: string;
  workflowDefinitionKey: string;
  workflowDefinitionVersion: string;
  scheduleKind: ScheduleKind;
  cronExpression?: string;
  runAt?: Date;
  timeZone?: string;
  payloadJson?: Record<string, unknown>;
  taskDescription?: string;
  idempotencyKeyTemplate?: string;
};

export type ListTaskSchedulesFilter = {
  tenantId: string;
  agentId?: string;
  userId?: string;
  status?: TaskScheduleStatus;
  limit?: number;
};

function resolveInitialNextRunAt(input: CreateTaskScheduleInput): Date | null {
  const tz = input.timeZone?.trim() || 'UTC';
  if (input.scheduleKind === 'ONCE') {
    return input.runAt ?? null;
  }
  if (!input.cronExpression?.trim()) {
    return null;
  }
  return computeNextCronRunAt(input.cronExpression.trim(), tz, new Date());
}

export function validateCreateTaskScheduleInput(input: CreateTaskScheduleInput): string | null {
  if (!input.workflowDefinitionKey.trim()) return 'workflowDefinitionKey is required';
  if (!input.workflowDefinitionVersion.trim()) return 'workflowDefinitionVersion is required';
  if (input.scheduleKind === 'ONCE') {
    if (!input.runAt || Number.isNaN(input.runAt.getTime())) {
      return 'runAt is required for one-time schedules';
    }
    if (input.runAt.getTime() <= Date.now() - 60_000) {
      return 'runAt must be in the future';
    }
    return null;
  }
  if (input.scheduleKind === 'CRON') {
    if (!input.cronExpression?.trim()) return 'cronExpression is required for cron schedules';
    const next = computeNextCronRunAt(input.cronExpression.trim(), input.timeZone ?? 'UTC');
    if (!next) return 'cronExpression is invalid';
    return null;
  }
  return 'scheduleKind must be ONCE or CRON';
}

export async function createTaskSchedule(input: CreateTaskScheduleInput) {
  const validationError = validateCreateTaskScheduleInput(input);
  if (validationError) {
    throw new Error(validationError);
  }

  const nextRunAt = resolveInitialNextRunAt(input);
  if (!nextRunAt) {
    throw new Error('Could not compute nextRunAt for schedule');
  }

  return prisma.askbTaskSchedule.create({
    data: {
      tenantId: input.tenantId,
      userId: input.userId,
      agentId: input.agentId,
      workflowDefinitionKey: input.workflowDefinitionKey.trim(),
      workflowDefinitionVersion: input.workflowDefinitionVersion.trim(),
      scheduleKind: input.scheduleKind,
      cronExpression: input.cronExpression?.trim() || null,
      runAt: input.scheduleKind === 'ONCE' ? input.runAt : null,
      timeZone: input.timeZone?.trim() || 'UTC',
      payloadJson: (input.payloadJson ?? {}) as Prisma.InputJsonValue,
      taskDescription: input.taskDescription?.trim() || null,
      status: 'ACTIVE',
      nextRunAt,
      idempotencyKeyTemplate: input.idempotencyKeyTemplate?.trim() || null,
    },
  });
}

export async function listTaskSchedules(filter: ListTaskSchedulesFilter) {
  const where: Prisma.AskbTaskScheduleWhereInput = {
    tenantId: filter.tenantId,
  };
  if (filter.agentId) where.agentId = filter.agentId;
  if (filter.userId) where.userId = filter.userId;
  if (filter.status) where.status = filter.status;

  return prisma.askbTaskSchedule.findMany({
    where,
    orderBy: [{ nextRunAt: 'asc' }, { createdAt: 'desc' }],
    take: filter.limit ?? 100,
  });
}

export async function getTaskScheduleForTenant(tenantId: string, scheduleId: string) {
  return prisma.askbTaskSchedule.findFirst({
    where: { id: scheduleId, tenantId },
  });
}

export async function cancelTaskSchedule(tenantId: string, scheduleId: string) {
  const row = await getTaskScheduleForTenant(tenantId, scheduleId);
  if (!row) return null;
  if (row.status === 'CANCELLED' || row.status === 'COMPLETED') {
    return row;
  }
  return prisma.askbTaskSchedule.update({
    where: { id: scheduleId },
    data: { status: 'CANCELLED', nextRunAt: null },
  });
}

async function executeScheduleRow(
  row: Awaited<ReturnType<typeof getTaskScheduleForTenant>>,
  tickAt: Date,
  options?: { force?: boolean },
): Promise<{ instanceId?: string; skipped?: boolean; error?: string }> {
  if (!row || row.status !== 'ACTIVE') {
    return { skipped: true };
  }
  if (!options?.force && row.nextRunAt && row.nextRunAt.getTime() > tickAt.getTime()) {
    return { skipped: true };
  }

  const bucket =
    row.scheduleKind === 'CRON'
      ? schedulerTimeBucketUtc(tickAt, 'hour')
      : schedulerTimeBucketUtc(row.runAt ?? tickAt, 'day');
  const idempotencyKey =
    row.idempotencyKeyTemplate?.trim() ||
    buildTaskScheduleIdempotencyKey(row.id, bucket);

  const payload =
    row.payloadJson && typeof row.payloadJson === 'object' && !Array.isArray(row.payloadJson)
      ? (row.payloadJson as Record<string, unknown>)
      : {};

  const started = await startWorkflowInstance({
    tenantId: row.tenantId,
    userId: row.userId ?? undefined,
    definitionKey: row.workflowDefinitionKey,
    definitionVersion: row.workflowDefinitionVersion,
    task: row.taskDescription ?? `Scheduled workflow ${row.workflowDefinitionKey}`,
    inputPayloadJson: {
      ...payload,
      scheduleId: row.id,
      agentId: row.agentId,
      scheduledAt: tickAt.toISOString(),
    },
    idempotencyKey,
    registrationSource: 'gentic-scheduler',
  });

  if (!started.ok || !started.instanceId) {
    await prisma.askbTaskSchedule.update({
      where: { id: row.id },
      data: { status: 'FAILED', lastRunAt: tickAt },
    });
    return { error: started.error ?? 'Failed to start workflow instance' };
  }

  let nextRunAt: Date | null = null;
  let status: TaskScheduleStatus = row.status as TaskScheduleStatus;
  if (row.scheduleKind === 'ONCE') {
    status = 'COMPLETED';
    nextRunAt = null;
  } else if (row.cronExpression) {
    nextRunAt = computeNextCronRunAt(row.cronExpression, row.timeZone, tickAt);
    status = nextRunAt ? 'ACTIVE' : 'FAILED';
  }

  await prisma.askbTaskSchedule.update({
    where: { id: row.id },
    data: {
      status,
      lastRunAt: tickAt,
      lastRunInstanceId: started.instanceId,
      nextRunAt,
    },
  });

  return { instanceId: started.instanceId };
}

export async function runTaskScheduleNow(tenantId: string, scheduleId: string) {
  const row = await getTaskScheduleForTenant(tenantId, scheduleId);
  if (!row) return null;
  if (row.status === 'CANCELLED') {
    throw new Error('Schedule is cancelled');
  }
  return executeScheduleRow(row, new Date(), { force: true });
}

export type TaskScheduleTickResult = {
  tickAt: string;
  dueCount: number;
  started: number;
  failed: number;
  skipped: number;
  instanceIds: string[];
};

/** P1X-1c: process due ACTIVE schedules (called from internal cron tick). */
export async function tickTaskSchedules(tickAt: Date = new Date()): Promise<TaskScheduleTickResult> {
  const dueRows = await prisma.askbTaskSchedule.findMany({
    where: {
      status: 'ACTIVE',
      nextRunAt: { lte: tickAt },
    },
    orderBy: { nextRunAt: 'asc' },
    take: 50,
  });

  const result: TaskScheduleTickResult = {
    tickAt: tickAt.toISOString(),
    dueCount: dueRows.length,
    started: 0,
    failed: 0,
    skipped: 0,
    instanceIds: [],
  };

  for (const row of dueRows) {
    const outcome = await executeScheduleRow(row, tickAt);
    if (outcome.skipped) {
      result.skipped += 1;
    } else if (outcome.error) {
      result.failed += 1;
    } else if (outcome.instanceId) {
      result.started += 1;
      result.instanceIds.push(outcome.instanceId);
    }
  }

  return result;
}
