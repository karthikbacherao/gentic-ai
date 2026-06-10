import { NextRequest, NextResponse } from 'next/server';
import prisma from '@repo/database';
import { resolveAdminSession } from '@/lib/integrations/admin-session';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const session = await resolveAdminSession(request);
  if (!session) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  const collections = await prisma.askbKnowledgeCollection.findMany({
    where: { tenantId: session.tenantId, status: 'active' },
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
  });

  const bindings = await prisma.askbSourceBinding.findMany({
    where: { tenantId: session.tenantId, status: 'active' },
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
  });

  return NextResponse.json({ success: true, collections, bindings });
}
