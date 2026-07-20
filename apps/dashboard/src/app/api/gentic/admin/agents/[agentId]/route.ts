import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@repo/database';
import { Prisma } from '@repo/database/client';
import { invalidateModelCache } from '@repo/prisma-extension-redis';
import {
  isGenticAuthFailure,
  requireGenticAdminSession,
} from '@/lib/gentic/admin/route-auth';
import { withNormalizedSessionPolicy } from '@/lib/gentic/agents/agent-config';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const patchSchema = z.object({
  name: z.string().min(1).max(256).optional(),
  status: z.enum(['draft', 'active', 'inactive']).optional(),
  configuration: z.record(z.string(), z.unknown()).optional(),
  knowledgeSourceIds: z.array(z.string()).optional(),
});

function bumpConfigurationVersion(
  existing: Record<string, unknown> | null,
  patch: Record<string, unknown>,
  actorUserId: string,
): Record<string, unknown> {
  const prior = existing && typeof existing === 'object' ? existing : {};
  const priorVersion =
    typeof prior.configurationVersion === 'number' && Number.isFinite(prior.configurationVersion)
      ? prior.configurationVersion
      : 0;
  return {
    ...prior,
    ...patch,
    configurationVersion: priorVersion + 1,
    actorUserId,
    updatedAt: new Date().toISOString(),
  };
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ agentId: string }> },
): Promise<NextResponse> {
  const auth = await requireGenticAdminSession(request);
  if (isGenticAuthFailure(auth)) return auth;

  const { agentId } = await context.params;
  const agent = await prisma.askbAgent.findFirst({
    where: { id: agentId, tenantId: auth.tenantId },
    select: {
      id: true,
      name: true,
      type: true,
      status: true,
      configuration: true,
      knowledgeSourceIds: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!agent) {
    return NextResponse.json({ success: false, error: 'Agent not found' }, { status: 404 });
  }

  return NextResponse.json({ success: true, agent });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ agentId: string }> },
): Promise<NextResponse> {
  const auth = await requireGenticAdminSession(request);
  if (isGenticAuthFailure(auth)) return auth;

  const { agentId } = await context.params;
  const parsed = patchSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: 'Invalid body' }, { status: 400 });
  }

  const existing = await prisma.askbAgent.findFirst({
    where: { id: agentId, tenantId: auth.tenantId },
    select: {
      id: true,
      configuration: true,
    },
  });

  if (!existing) {
    return NextResponse.json({ success: false, error: 'Agent not found' }, { status: 404 });
  }

  const priorConfig =
    existing.configuration && typeof existing.configuration === 'object'
      ? (existing.configuration as Record<string, unknown>)
      : {};

  const configPatch =
    parsed.data.configuration && Object.keys(parsed.data.configuration).length > 0
      ? bumpConfigurationVersion(
          priorConfig,
          withNormalizedSessionPolicy(parsed.data.configuration),
          auth.userId,
        )
      : undefined;

  const updated = await prisma.askbAgent.update({
    where: { id: agentId },
    data: {
      ...(parsed.data.name ? { name: parsed.data.name.trim() } : {}),
      ...(parsed.data.status ? { status: parsed.data.status } : {}),
      ...(configPatch ? { configuration: configPatch as Prisma.InputJsonValue } : {}),
      ...(parsed.data.knowledgeSourceIds
        ? { knowledgeSourceIds: parsed.data.knowledgeSourceIds }
        : {}),
    },
    select: {
      id: true,
      name: true,
      type: true,
      status: true,
      configuration: true,
      knowledgeSourceIds: true,
      updatedAt: true,
    },
  });

  await invalidateModelCache('askbAgent');

  return NextResponse.json({ success: true, agent: updated });
}
