import { NextRequest } from 'next/server';
import { isAskableTenantId } from '@/lib/admin/tenant-registry';
import {
  platformError,
  requirePlatformScope,
  requirePublicSchema,
  scopedPlatformOk,
} from '@/lib/platform';
import prisma from '@repo/database';
import { prismaUncachedArgs } from '@repo/prisma-extension-redis';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const scope = await requirePlatformScope(request, 'agent');
  if (scope instanceof Response) return scope;

  const schemaError = requirePublicSchema(scope);
  if (schemaError) return schemaError;

  const limit = Math.min(100, Number.parseInt(request.nextUrl.searchParams.get('limit') ?? '50', 10) || 50);

  const agents = await prisma.askbAgent.findMany(
    prismaUncachedArgs({
      where: isAskableTenantId(scope.tenantId)
        ? { tenantId: scope.tenantId }
        : { tenantId: scope.tenantId, userId: scope.userId },
      orderBy: { updatedAt: 'desc' },
      take: limit,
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

  return scopedPlatformOk(scope, { agents });
}

export async function POST(request: NextRequest) {
  const scope = await requirePlatformScope(request, 'agent');
  if (scope instanceof Response) return scope;

  const schemaError = requirePublicSchema(scope);
  if (schemaError) return schemaError;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return platformError(400, 'invalid_json', 'Request body must be JSON');
  }

  const payload = typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : {};
  const name = typeof payload.name === 'string' ? payload.name.trim() : '';
  const type = typeof payload.type === 'string' ? payload.type.trim() : '';
  if (!name || !type) {
    return platformError(400, 'validation_error', 'name and type are required');
  }

  const agent = await prisma.askbAgent.create({
    data: {
      tenantId: scope.tenantId,
      userId: scope.userId,
      name,
      type,
      status: 'active',
      configuration: typeof payload.configuration === 'object' && payload.configuration !== null
        ? payload.configuration
        : {},
      knowledgeSourceIds: Array.isArray(payload.knowledgeSourceIds)
        ? payload.knowledgeSourceIds.filter((id): id is string => typeof id === 'string')
        : [],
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

  return scopedPlatformOk(scope, { agent }, 201);
}
