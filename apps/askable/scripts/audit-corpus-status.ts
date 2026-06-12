/**
 * Corpus + indexing status for a tenant/collection.
 * Usage: ASKABLE_AUDIT_ENV=production npx tsx scripts/audit-corpus-status.ts <tenantId> [collectionId]
 */
import path from 'path';
import { config } from 'dotenv';

const appRoot = path.join(__dirname, '..');
config({ path: path.join(appRoot, '.env') });
const envName = process.env.ASKABLE_AUDIT_ENV?.trim() || 'development';
config({ path: path.join(appRoot, `.env.${envName}`) });
process.env.PRISMA_REDIS_CACHE = 'false';
delete process.env.REDIS_URL;

const tenantId = process.argv[2]?.trim();
const collectionIdArg = process.argv[3]?.trim();

if (!tenantId) {
  console.error('Usage: npx tsx scripts/audit-corpus-status.ts <tenantId> [collectionId]');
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

  const collectionId = collection?.id ?? collectionIdArg ?? null;

  const jobStatuses = await prisma.askbIngestJob.groupBy({
    by: ['status', 'jobType'],
    where: { tenantId },
    _count: { _all: true },
  });

  const docsInCollection = collectionId
    ? await prisma.askbSourceDocument.count({
        where: { tenantId, knowledgeCollectionId: collectionId },
      })
    : 0;
  const docsNullCollection = await prisma.askbSourceDocument.count({
    where: { tenantId, knowledgeCollectionId: null },
  });
  const chunksInCollection = collectionId
    ? await prisma.askbSourceChunk.count({
        where: {
          tenantId,
          sourceDocument: { knowledgeCollectionId: collectionId },
        },
      })
    : 0;
  const chunksTotal = await prisma.askbSourceChunk.count({ where: { tenantId } });

  const pub = collectionId
    ? await prisma.askbKnowledgePublication.findFirst({
        where: { tenantId, knowledgeCollectionId: collectionId },
        orderBy: { updatedAt: 'desc' },
      })
    : null;

  const stuckRunning = await prisma.askbIngestJob.count({
    where: { tenantId, status: 'RUNNING', completedAt: { not: null } },
  });

  const errors = await prisma.askbIngestJob.findMany({
    where: { tenantId, errorMessage: { not: null } },
    select: {
      id: true,
      jobType: true,
      status: true,
      errorMessage: true,
      payload: true,
      completedAt: true,
    },
    orderBy: { updatedAt: 'desc' },
    take: 10,
  });

  const parentCrawl = await prisma.askbIngestJob.findFirst({
    where: { tenantId, jobType: 'INGEST_SITE_CRAWL' },
    orderBy: { createdAt: 'desc' },
    select: { id: true, status: true, payload: true, completedAt: true },
  });

  console.log('=== CORPUS STATUS ===');
  console.log(
    JSON.stringify(
      {
        tenantId,
        env: envName,
        collection: collection
          ? { id: collection.id, name: collection.name, status: collection.status }
          : null,
        jobStatuses,
        corpus: {
          docsInCollection,
          docsNullCollection,
          docsTotal: docsInCollection + docsNullCollection,
          chunksInCollection,
          chunksTotal,
        },
        publication: pub
          ? {
              id: pub.id,
              status: pub.status,
              sourceDocumentCount: pub.sourceDocumentCount,
              sourceChunkCount: pub.sourceChunkCount,
              updatedAt: pub.updatedAt,
            }
          : null,
        stuckRunningJobs: stuckRunning,
        parentCrawl,
      },
      null,
      2,
    ),
  );

  if (errors.length > 0) {
    console.log('\n=== JOB ERRORS ===');
    for (const e of errors) {
      const payload = e.payload as Record<string, string> | null;
      console.log(
        JSON.stringify({
          id: e.id,
          type: e.jobType,
          status: e.status,
          page: payload?.pageUrl ?? payload?.canonicalUrl,
          error: e.errorMessage?.split('\n').slice(0, 2).join(' '),
          completedAt: e.completedAt,
        }),
      );
    }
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
