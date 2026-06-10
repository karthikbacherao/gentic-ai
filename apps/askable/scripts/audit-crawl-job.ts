/**
 * Inspect site crawl job + checkpoint for a tenant.
 * Usage: ASKABLE_AUDIT_ENV=production npx tsx scripts/audit-crawl-job.ts <tenantId>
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
if (!tenantId) {
  console.error('Usage: npx tsx scripts/audit-crawl-job.ts <tenantId>');
  process.exit(1);
}

async function main() {
  const { default: prisma } = await import('@repo/database');

  const job = await prisma.askbIngestJob.findFirst({
    where: { tenantId, jobType: 'INGEST_SITE_CRAWL' },
    orderBy: { createdAt: 'desc' },
    include: {
      crawlCheckpoint: true,
      childJobs: { orderBy: { createdAt: 'asc' }, take: 50 },
    },
  });

  if (!job) {
    console.log('No INGEST_SITE_CRAWL job found for tenant', tenantId);
    await prisma.$disconnect();
    return;
  }

  console.log('=== SITE CRAWL JOB ===');
  console.log(
    JSON.stringify(
      {
        id: job.id,
        status: job.status,
        createdAt: job.createdAt,
        startedAt: job.startedAt,
        completedAt: job.completedAt,
        errorMessage: job.errorMessage,
        payload: job.payload,
      },
      null,
      2,
    ),
  );

  console.log('\n=== CRAWL CHECKPOINT ===');
  console.log(JSON.stringify(job.crawlCheckpoint, null, 2));

  console.log(`\n=== CHILD PAGE JOBS (${job.childJobs.length}) ===`);
  for (const c of job.childJobs) {
    console.log(
      JSON.stringify({
        id: c.id,
        status: c.status,
        ingestArtifactId: c.ingestArtifactId,
        errorMessage: c.errorMessage,
        completedAt: c.completedAt,
        payload: c.payload,
      }),
    );
  }

  const docs = await prisma.askbSourceDocument.count({ where: { tenantId } });
  const chunks = await prisma.askbSourceChunk.count({ where: { tenantId } });
  const artifacts = await prisma.askbIngestArtifact.count({ where: { tenantId } });
  console.log('\n=== CORPUS ===', { sourceDocuments: docs, sourceChunks: chunks, ingestArtifacts: artifacts });

  await prisma.$disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
