import { NextRequest } from 'next/server';
import prisma from '@repo/database';
import { prismaUncachedArgs } from '@repo/prisma-extension-redis';
import {
  platformError,
  requirePlatformScope,
  requirePublicSchema,
  scopedPlatformOk,
} from '@/lib/platform';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type RouteContext = { params: Promise<{ agentId: string }> };

export async function GET(request: NextRequest, context: RouteContext) {
  const scope = await requirePlatformScope(request, 'agent');
  if (scope instanceof Response) return scope;

  const schemaError = requirePublicSchema(scope);
  if (schemaError) return schemaError;

  const { agentId } = await context.params;
  const agent = await prisma.askbAgent.findFirst(
    prismaUncachedArgs({
      where: { id: agentId, tenantId: scope.tenantId },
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
    }),
  );
  if (!agent) {
    return platformError(404, 'not_found', 'Agent not found for this tenant');
  }
  return scopedPlatformOk(scope, { agent });
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const scope = await requirePlatformScope(request, 'agent');
  if (scope instanceof Response) return scope;

  const schemaError = requirePublicSchema(scope);
  if (schemaError) return schemaError;

  const { agentId } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return platformError(400, 'invalid_json', 'Request body must be JSON');
  }

  const payload = typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : {};
  const existing = await prisma.askbAgent.findFirst({
    where: { id: agentId, tenantId: scope.tenantId },
  });
  if (!existing) {
    return platformError(404, 'not_found', 'Agent not found for this tenant');
  }

  const agent = await prisma.askbAgent.update({
    where: { id: agentId },
    data: {
      name: typeof payload.name === 'string' ? payload.name.trim() : undefined,
      status: typeof payload.status === 'string' ? payload.status : undefined,
      configuration:
        typeof payload.configuration === 'object' && payload.configuration !== null
          ? payload.configuration
          : undefined,
      knowledgeSourceIds: Array.isArray(payload.knowledgeSourceIds)
        ? payload.knowledgeSourceIds.filter((id): id is string => typeof id === 'string')
        : undefined,
    },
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

  return scopedPlatformOk(scope, { agent });
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const scope = await requirePlatformScope(request, 'agent');
  if (scope instanceof Response) return scope;

  const schemaError = requirePublicSchema(scope);
  if (schemaError) return schemaError;

  const { agentId } = await context.params;
  const existing = await prisma.askbAgent.findFirst({
    where: { id: agentId, tenantId: scope.tenantId },
  });
  if (!existing) {
    return platformError(404, 'not_found', 'Agent not found for this tenant');
  }

  await prisma.askbAgent.delete({ where: { id: agentId } });
  return scopedPlatformOk(scope, { ok: true });
}
