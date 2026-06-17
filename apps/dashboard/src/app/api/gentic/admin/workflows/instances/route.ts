/**
 * Workflow instances — list (GET) and manual start (POST).
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@repo/database';
import { isGenticAuthFailure, requireGenticAdminSession } from '@/lib/gentic/admin/route-auth';
import {
  workflowManagerAuthHeaders,
  workflowManagerBaseUrl,
  workflowManagerInstanceDashboardUrl,
} from '@/lib/gentic/admin/service-urls';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const VALID_STATUSES = new Set([
  'PENDING',
  'RUNNING',
  'COMPLETED',
  'FAILED',
  'INTERRUPTED',
  'COMPENSATING',
  'AWAITING_HUMAN',
  'PAUSED',
]);

export async function GET(request: NextRequest): Promise<NextResponse> {
  const auth = await requireGenticAdminSession(request);
  if (isGenticAuthFailure(auth)) return auth;
  const session = auth;

  const { searchParams } = new URL(request.url);
  const statusParam = searchParams.get('status')?.trim();
  const definitionKey = searchParams.get('definitionKey')?.trim();
  const limitRaw = Number(searchParams.get('limit') ?? '50');
  const take = Number.isFinite(limitRaw) ? Math.min(Math.max(1, limitRaw), 100) : 50;

  const instances = await prisma.askableWmInstance.findMany({
    where: {
      tenantId: session.tenantId,
      ...(statusParam && VALID_STATUSES.has(statusParam)
        ? { status: statusParam as never }
        : {}),
      ...(definitionKey ? { definitionKey } : {}),
    },
    orderBy: { updatedAt: 'desc' },
    take,
    include: {
      transitions: {
        orderBy: { seq: 'desc' },
        take: 8,
      },
    },
  });

  return NextResponse.json({
    success: true,
    instances: instances.map((row) => ({
      id: row.id,
      definitionKey: row.definitionKey,
      definitionVersion: row.definitionVersion,
      status: row.status,
      currentStepId: row.currentStepId,
      correlationId: row.correlationId,
      startedAt: row.startedAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      dashboardUrl: workflowManagerInstanceDashboardUrl(row.id),
      transitions: row.transitions
        .slice()
        .reverse()
        .map((t) => ({
          id: t.id,
          seq: t.seq,
          type: t.type,
          stepId: t.stepId,
          shardId: t.shardId,
          actorType: t.actorType,
          actorId: t.actorId,
          createdAt: t.createdAt.toISOString(),
          payloadJson: t.payloadJson,
        })),
    })),
  });
}

const startSchema = z.object({
  definitionKey: z.string().min(1),
  definitionVersion: z.string().min(1),
  task: z.string().optional(),
  inputPayloadJson: z.record(z.string(), z.unknown()).optional(),
});

export async function POST(request: NextRequest): Promise<NextResponse> {
  const auth = await requireGenticAdminSession(request);
  if (isGenticAuthFailure(auth)) return auth;
  const session = auth;

  const wmBase = workflowManagerBaseUrl();
  if (!wmBase) {
    return NextResponse.json(
      { success: false, error: 'WORKFLOW_MANAGER_BASE_URL is not configured' },
      { status: 503 },
    );
  }

  const parsed = startSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: 'Invalid body' }, { status: 400 });
  }

  const idempotencyKey = `gentic-manual-${session.tenantId}-${parsed.data.definitionKey}-${Date.now()}`;
  const res = await fetch(`${wmBase}/api/v1/instances`, {
    method: 'POST',
    headers: {
      ...workflowManagerAuthHeaders(),
      'Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify({
      tenantId: session.tenantId,
      userId: session.userId,
      definitionKey: parsed.data.definitionKey,
      definitionVersion: parsed.data.definitionVersion,
      task: parsed.data.task ?? 'Manual run from Gentic dashboard',
      inputPayloadJson: parsed.data.inputPayloadJson ?? {},
      registrationSource: 'gentic-dashboard',
    }),
  });

  const json = await res.json();
  const instanceId =
    typeof json.instance?.id === 'string'
      ? json.instance.id
      : typeof json.id === 'string'
        ? json.id
        : undefined;
  return NextResponse.json(
    {
      success: res.ok,
      ...json,
      instanceId,
      dashboardUrl: instanceId ? workflowManagerInstanceDashboardUrl(instanceId) : null,
    },
    { status: res.status },
  );
}
