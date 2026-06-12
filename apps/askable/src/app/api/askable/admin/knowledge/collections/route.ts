import { NextRequest, NextResponse } from 'next/server';
import prisma from '@repo/database';
import { prismaUncachedArgs } from '@repo/prisma-extension-redis';
import { resolveAdminSession } from '@/lib/integrations/admin-session';
import { assertUserMayAccessTenant } from '@/lib/admin/tenant-registry';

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

  const collections = await prisma.askbKnowledgeCollection.findMany(
    prismaUncachedArgs({
      where: { tenantId, status: 'active' },
      orderBy: [{ isDefault: 'desc' }, { updatedAt: 'desc' }],
      select: {
        id: true,
        key: true,
        name: true,
        crawlMode: true,
        maxPages: true,
        isDefault: true,
        publication: {
          select: {
            sourceDocumentCount: true,
            sourceChunkCount: true,
            latestProcessedAt: true,
            isDegradedRead: true,
          },
        },
      },
    }),
  );

  const bindings = await prisma.askbSourceBinding.findMany(
    prismaUncachedArgs({
      where: { tenantId, status: 'active' },
      select: {
        id: true,
        canonicalUrl: true,
        sourceType: true,
        knowledgeCollectionId: true,
        crawlMode: true,
        lastSyncedAt: true,
      },
      orderBy: { updatedAt: 'desc' },
      take: 50,
    }),
  );

  return NextResponse.json({ success: true, tenantId, collections, bindings });
}
