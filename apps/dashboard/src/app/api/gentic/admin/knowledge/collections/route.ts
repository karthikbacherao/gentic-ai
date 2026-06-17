import { NextRequest, NextResponse } from 'next/server';
import prisma from '@repo/database';
import { prismaUncachedArgs } from '@repo/prisma-extension-redis';
import {
  isGenticAuthFailure,
  requireGenticAdminSession,
} from '@/lib/gentic/admin/route-auth';
import { postKnowledgeCollection } from './create-handler';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const auth = await requireGenticAdminSession(request);
  if (isGenticAuthFailure(auth)) return auth;

  const tenantId = auth.tenantId;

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

export async function POST(request: NextRequest): Promise<NextResponse> {
  return postKnowledgeCollection(request);
}
