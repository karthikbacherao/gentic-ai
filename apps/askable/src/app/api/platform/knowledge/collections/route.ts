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

export async function GET(request: NextRequest) {
  const scope = await requirePlatformScope(request, 'knowledge');
  if (scope instanceof Response) return scope;

  const schemaError = requirePublicSchema(scope);
  if (schemaError) return schemaError;

  const collections = await prisma.askbKnowledgeCollection.findMany(
    prismaUncachedArgs({
      where: { tenantId: scope.tenantId, status: 'active' },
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
      where: { tenantId: scope.tenantId, status: 'active' },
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

  return scopedPlatformOk(scope, { collections, bindings });
}
