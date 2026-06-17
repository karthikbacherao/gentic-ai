/**
 * Single workflow instance with full transition timeline (Sprint 13 — GD-7f).
 */

import { NextRequest, NextResponse } from 'next/server';
import prisma from '@repo/database';
import { isGenticAuthFailure, requireGenticAdminSession } from '@/lib/gentic/admin/route-auth';
import { workflowManagerInstanceDashboardUrl } from '@/lib/gentic/admin/service-urls';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type RouteContext = { params: Promise<{ instanceId: string }> };

export async function GET(
  request: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  const auth = await requireGenticAdminSession(request);
  if (isGenticAuthFailure(auth)) return auth;
  const session = auth;

  const { instanceId } = await context.params;
  const transitionLimitRaw = Number(new URL(request.url).searchParams.get('transitionLimit') ?? '200');
  const transitionLimit = Number.isFinite(transitionLimitRaw)
    ? Math.min(Math.max(1, transitionLimitRaw), 500)
    : 200;

  const instance = await prisma.askableWmInstance.findFirst({
    where: { id: instanceId, tenantId: session.tenantId },
    include: {
      transitions: {
        orderBy: { seq: 'asc' },
        take: transitionLimit,
      },
      definition: {
        select: { compiledGraphJson: true, sourceMarkdown: true },
      },
    },
  });

  if (!instance) {
    return NextResponse.json({ success: false, error: 'Instance not found' }, { status: 404 });
  }

  return NextResponse.json({
    success: true,
    instance: {
      id: instance.id,
      definitionKey: instance.definitionKey,
      definitionVersion: instance.definitionVersion,
      status: instance.status,
      currentStepId: instance.currentStepId,
      correlationId: instance.correlationId,
      startedAt: instance.startedAt.toISOString(),
      updatedAt: instance.updatedAt.toISOString(),
      inputPayloadJson: instance.inputPayloadJson,
      dashboardUrl: workflowManagerInstanceDashboardUrl(instance.id),
      compiledGraphJson: instance.definition?.compiledGraphJson ?? null,
      sourceMarkdown: instance.definition?.sourceMarkdown ?? null,
      transitions: instance.transitions.map((t) => ({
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
    },
  });
}
