/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module askable/api/admin/schedules
 *
 * Wave 3 (P1X-1b): tenant-scoped schedule list + create.
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { isGenticAuthFailure, requireGenticAdminSession } from '@/lib/gentic/admin/route-auth';
import { workflowManagerInstanceDashboardUrl } from '@/lib/gentic/admin/service-urls';
import {
  createTaskSchedule,
  listTaskSchedules,
  type ScheduleKind,
} from '@/lib/gentic/schedules/task-schedule-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const createSchema = z.object({
  workflowDefinitionKey: z.string().min(1),
  workflowDefinitionVersion: z.string().min(1),
  scheduleKind: z.enum(['ONCE', 'CRON']),
  cronExpression: z.string().optional(),
  runAt: z.string().datetime().optional(),
  timeZone: z.string().optional(),
  payloadJson: z.record(z.string(), z.unknown()).optional(),
  taskDescription: z.string().max(2048).optional(),
  agentId: z.string().optional(),
  idempotencyKeyTemplate: z.string().optional(),
});

export async function GET(request: NextRequest): Promise<NextResponse> {
  const auth = await requireGenticAdminSession(request);
  if (isGenticAuthFailure(auth)) return auth;
  const session = auth;

  const agentId = request.nextUrl.searchParams.get('agentId')?.trim() || undefined;
  const statusParam = request.nextUrl.searchParams.get('status')?.trim();
  const status =
    statusParam === 'ACTIVE' ||
    statusParam === 'CANCELLED' ||
    statusParam === 'COMPLETED' ||
    statusParam === 'FAILED'
      ? statusParam
      : undefined;

  const schedules = await listTaskSchedules({
    tenantId: session.tenantId,
    agentId,
    status,
  });

  return NextResponse.json({
    success: true,
    schedules: schedules.map((s) => ({
      ...s,
      dashboardUrl: s.lastRunInstanceId
        ? workflowManagerInstanceDashboardUrl(s.lastRunInstanceId)
        : null,
    })),
  });
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const auth = await requireGenticAdminSession(request);
  if (isGenticAuthFailure(auth)) return auth;
  const session = auth;

  const parsed = createSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: 'Invalid body' }, { status: 400 });
  }

  try {
    const schedule = await createTaskSchedule({
      tenantId: session.tenantId,
      userId: session.userId,
      agentId: parsed.data.agentId,
      workflowDefinitionKey: parsed.data.workflowDefinitionKey,
      workflowDefinitionVersion: parsed.data.workflowDefinitionVersion,
      scheduleKind: parsed.data.scheduleKind as ScheduleKind,
      cronExpression: parsed.data.cronExpression,
      runAt: parsed.data.runAt ? new Date(parsed.data.runAt) : undefined,
      timeZone: parsed.data.timeZone,
      payloadJson: parsed.data.payloadJson,
      taskDescription: parsed.data.taskDescription,
      idempotencyKeyTemplate: parsed.data.idempotencyKeyTemplate,
    });

    return NextResponse.json({ success: true, schedule }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create schedule',
      },
      { status: 422 },
    );
  }
}
