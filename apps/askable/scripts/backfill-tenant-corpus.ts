/**
 * Link ingested source documents to a knowledge collection and refresh publication.
 *
 * Usage:
 *   ASKABLE_AUDIT_ENV=production npx tsx scripts/backfill-tenant-corpus.ts <tenantId> [collectionId]
 *   ASKABLE_AUDIT_ENV=production npx tsx scripts/backfill-tenant-corpus.ts <tenantId> --apply --yes
 */
import path from 'path';
import { config } from 'dotenv';

const appRoot = path.join(__dirname, '..');
config({ path: path.join(appRoot, '.env') });
const envName = process.env.ASKABLE_AUDIT_ENV?.trim() || 'development';
config({ path: path.join(appRoot, `.env.${envName}`) });
process.env.PRISMA_REDIS_CACHE = 'false';
delete process.env.REDIS_URL;
delete process.env.ASKABLE_AGENT_MEM_REDIS_URL;

const args = process.argv.slice(2);
const apply = args.includes('--apply');
const yes = args.includes('--yes');
const positional = args.filter((a) => !a.startsWith('--'));
const tenantId = positional[0]?.trim();
const collectionIdArg = positional[1]?.trim();

if (!tenantId) {
  console.error(
    'Usage: ASKABLE_AUDIT_ENV=production npx tsx scripts/backfill-tenant-corpus.ts <tenantId> [collectionId] [--apply] [--yes]',
  );
  process.exit(1);
}

async function main() {
  const { default: prisma } = await import('@repo/database');

  const collection =
    collectionIdArg
      ? await prisma.askbKnowledgeCollection.findUnique({ where: { id: collectionIdArg } })
      : await prisma.askbKnowledgeCollection.findFirst({
          where: { tenantId, status: 'active' },
          orderBy: { updatedAt: 'desc' },
        });

  if (!collection || collection.tenantId !== tenantId) {
    throw new Error(`No active knowledge collection found for tenant ${tenantId}`);
  }

  const userId = collection.userId;
  const docsBefore = await prisma.askbSourceDocument.count({
    where: { tenantId, knowledgeCollectionId: null },
  });

  const docsInCollection = await prisma.askbSourceDocument.findMany({
    where: { tenantId, knowledgeCollectionId: collection.id },
    include: { sourceChunks: { select: { id: true } } },
  });

  console.log('=== CORPUS BACKFILL ===');
  console.log({
    tenantId,
    env: envName,
    apply,
    collection: { id: collection.id, name: collection.name },
    docsMissingCollectionId: docsBefore,
    docsAlreadyLinked: docsInCollection.length,
  });

  if (apply) {
    if (envName === 'production' && !yes) {
      console.error('Production requires --yes with --apply');
      process.exit(2);
    }

    const linked = await prisma.askbSourceDocument.updateMany({
      where: { tenantId, knowledgeCollectionId: null },
      data: { knowledgeCollectionId: collection.id },
    });
    console.log(`Linked ${linked.count} source document(s) to collection ${collection.id}`);
  } else if (docsBefore > 0) {
    console.log(`Would link ${docsBefore} source document(s) to collection ${collection.id}`);
  }

  const allDocs = await prisma.askbSourceDocument.findMany({
    where: { tenantId, knowledgeCollectionId: collection.id },
    include: { sourceChunks: { select: { id: true } } },
  });

  const sourceDocumentCount = allDocs.length;
  const sourceChunkCount = allDocs.reduce((n, d) => n + d.sourceChunks.length, 0);
  const latestHandedOffAt = allDocs.reduce<Date | null>((latest, doc) => {
    if (!latest || doc.handedOffAt > latest) return doc.handedOffAt;
    return latest;
  }, null);

  const manifestJson = {
    version: 'v1',
    tenantId,
    knowledgeCollectionId: collection.id,
    sourceDocumentCount,
    sourceChunkCount,
    latestHandedOffAt: latestHandedOffAt?.toISOString() ?? null,
    backfilledAt: new Date().toISOString(),
    backfillNote: 'manual corpus link via backfill-tenant-corpus.ts',
  };

  console.log('\n=== PUBLICATION ===');
  console.log({ sourceDocumentCount, sourceChunkCount, latestHandedOffAt });

  if (apply) {
    const publication = await prisma.askbKnowledgePublication.upsert({
      where: { knowledgeCollectionId: collection.id },
      create: {
        tenantId,
        userId,
        knowledgeCollectionId: collection.id,
        manifestJson,
        sourceDocumentCount,
        sourceChunkCount,
        latestHandedOffAt,
        latestProcessedAt: latestHandedOffAt,
        lagSeconds: 0,
        isDegradedRead: false,
        publishedAt: new Date(),
      },
      update: {
        userId,
        manifestJson,
        sourceDocumentCount,
        sourceChunkCount,
        latestHandedOffAt,
        latestProcessedAt: latestHandedOffAt,
        lagSeconds: 0,
        isDegradedRead: false,
        degradedReason: null,
        publishedAt: new Date(),
      },
    });
    console.log('Publication upserted:', publication.id);

    const stuckPages = await prisma.askbIngestJob.updateMany({
      where: {
        tenantId,
        jobType: 'INGEST_PAGE',
        status: 'RUNNING',
        completedAt: { not: null },
      },
      data: { status: 'COMPLETED' },
    });

    const parent = await prisma.askbIngestJob.findFirst({
      where: { tenantId, jobType: 'INGEST_SITE_CRAWL' },
      orderBy: { createdAt: 'desc' },
    });
    if (parent) {
      const payload = (parent.payload ?? {}) as Record<string, unknown>;
      const pagesQueued = Number(payload.pagesQueued ?? 0);
      const pagesCompleted = Number(payload.pagesCompleted ?? 0);
      if (pagesQueued > 0 && pagesCompleted >= pagesQueued) {
        await prisma.askbIngestJob.update({
          where: { id: parent.id },
          data: {
            status: 'COMPLETED',
            completedAt: parent.completedAt ?? new Date(),
            payload: { ...payload, stage: 'completed' },
          },
        });
        await prisma.askbIngestCrawlCheckpoint.updateMany({
          where: { parentJobId: parent.id },
          data: { status: 'completed' },
        });
        console.log('Parent crawl marked COMPLETED');
      }
    }

    console.log(`Marked ${stuckPages.count} page job(s) COMPLETED`);
  } else if (docsBefore > 0 || !sourceDocumentCount) {
    console.log('Re-run with --apply' + (envName === 'production' ? ' --yes' : '') + ' to persist.');
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    const { default: prisma } = await import('@repo/database');
    await prisma.$disconnect();
  });
