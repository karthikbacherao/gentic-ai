import { NextRequest, NextResponse } from 'next/server';
import prisma from '@repo/database';
import { prismaUncachedArgs } from '@repo/prisma-extension-redis';
import { resolveAdminSession } from '@/lib/integrations/admin-session';
import {
  assertUserMayAccessTenant,
  isAskableTenantId,
} from '@/lib/admin/tenant-registry';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const session = await resolveAdminSession(request);
  if (!session) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  const requestedTenantId = request.nextUrl.searchParams.get('tenantId')?.trim();
  const tenantId = requestedTenantId || session.tenantId;

  try {
    await assertUserMayAccessTenant(tenantId, session.userId, session.email);
  } catch {
    return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
  }

  const limit = Math.min(100, Number.parseInt(request.nextUrl.searchParams.get('limit') ?? '50', 10) || 50);

  const agents = await prisma.askbAgent.findMany(
    prismaUncachedArgs({
      where: isAskableTenantId(tenantId)
        ? { tenantId }
        : { tenantId, userId: session.userId },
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

  return NextResponse.json({ success: true, tenantId, agents });
}
