import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@repo/database';
import { Prisma } from '@repo/database/client';
import { invalidateModelCache } from '@repo/prisma-extension-redis';
import { suggestUniqueAgentId } from '@/lib/gentic/admin/agent-id';
import {
  isGenticAuthFailure,
  requireGenticAdminSession,
} from '@/lib/gentic/admin/route-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const createSchema = z.object({
  name: z.string().min(1).max(256),
  type: z.string().min(1).max(64).default('support'),
  status: z.enum(['draft', 'active', 'inactive']).default('draft'),
  configuration: z.record(z.string(), z.unknown()).optional(),
  knowledgeSourceIds: z.array(z.string()).optional(),
});

export async function GET(request: NextRequest): Promise<NextResponse> {
  const auth = await requireGenticAdminSession(request);
  if (isGenticAuthFailure(auth)) return auth;

  const limit = Math.min(
    100,
    Number.parseInt(request.nextUrl.searchParams.get('limit') ?? '50', 10) || 50,
  );

  const agents = await prisma.askbAgent.findMany({
    where: { tenantId: auth.tenantId },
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
  });

  return NextResponse.json({
    success: true,
    tenantId: auth.tenantId,
    agents,
  });
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const auth = await requireGenticAdminSession(request);
  if (isGenticAuthFailure(auth)) return auth;

  const parsed = createSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: 'Invalid body' }, { status: 400 });
  }

  const { id } = await suggestUniqueAgentId(parsed.data.name);
  const configuration = {
    ...(parsed.data.configuration ?? {}),
    configurationVersion: 1,
    actorUserId: auth.userId,
    updatedAt: new Date().toISOString(),
  };

  const agent = await prisma.askbAgent.create({
    data: {
      id,
      name: parsed.data.name.trim(),
      tenantId: auth.tenantId,
      userId: auth.userId,
      type: parsed.data.type,
      status: parsed.data.status,
      configuration: configuration as Prisma.InputJsonValue,
      knowledgeSourceIds: parsed.data.knowledgeSourceIds ?? [],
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

  await invalidateModelCache('askbAgent');

  return NextResponse.json({ success: true, agent }, { status: 201 });
}
