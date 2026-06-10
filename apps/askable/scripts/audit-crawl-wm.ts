/**
 * WM instances linked to a site crawl and its page child jobs.
 * Usage: ASKABLE_AUDIT_ENV=production npx tsx scripts/audit-crawl-wm.ts <parentCrawlJobId> [tenantId]
 */
import path from 'path';
import { config } from 'dotenv';

const appRoot = path.join(__dirname, '..');
config({ path: path.join(appRoot, '.env') });
const envName = process.env.ASKABLE_AUDIT_ENV?.trim() || 'development';
config({ path: path.join(appRoot, `.env.${envName}`) });
process.env.PRISMA_REDIS_CACHE = 'false';
delete process.env.REDIS_URL;

const parentJobId = process.argv[2]?.trim();
const tenantId = process.argv[3]?.trim() || 'www.supabase.com';

if (!parentJobId) {
  console.error('Usage: npx tsx scripts/audit-crawl-wm.ts <parentCrawlJobId> [tenantId]');
  process.exit(1);
}

async function main() {
  const { default: prisma } = await import('@repo/database');

  const parent = await prisma.askbIngestJob.findFirst({
    where: { id: parentJobId, tenantId },
    include: { childJobs: { orderBy: { createdAt: 'asc' }, take: 5 } },
  });

  if (!parent) {
    console.log('Parent job not found');
    await prisma.$disconnect();
    return;
  }

  console.log('=== PARENT CRAWL ===');
  console.log(JSON.stringify({ id: parent.id, status: parent.status, payload: parent.payload }, null, 2));

  const parentPayload = parent.payload as Record<string, unknown> | null;
  const wmKeys = [
    `ingest:wm:crawl:${tenantId}:${parent.id}`,
    ...(parentPayload?.wmInstanceId ? [String(parentPayload.wmInstanceId)] : []),
  ];

  const parentWm = await prisma.askableWmInstance.findMany({
    where: {
      tenantId,
      OR: [
        { idempotencyKey: wmKeys[0] },
        ...(parentPayload?.wmInstanceId
          ? [{ id: String(parentPayload.wmInstanceId) }]
          : []),
      ],
    },
    orderBy: { startedAt: 'desc' },
    take: 5,
  });
  console.log('\n=== PARENT WM INSTANCES ===');
  console.log(JSON.stringify(parentWm, null, 2));

  console.log(`\n=== PAGE JOBS (sample ${parent.childJobs.length}) ===`);
  for (const child of parent.childJobs) {
    const idem = `ingest:wm:page:${tenantId}:${child.id}`;
    const wm = await prisma.askableWmInstance.findFirst({
      where: { tenantId, idempotencyKey: idem },
      orderBy: { startedAt: 'desc' },
    });
    console.log(
      JSON.stringify({
        jobId: child.id,
        status: child.status,
        pageUrl: (child.payload as Record<string, unknown>)?.pageUrl,
        wmInstance: wm
          ? {
              id: wm.id,
              status: wm.status,
              definitionKey: wm.definitionKey,
              currentStepId: wm.currentStepId,
              idempotencyKey: wm.idempotencyKey,
            }
          : null,
      }),
    );
  }

  const totalChildren = await prisma.askbIngestJob.count({
    where: { parentJobId: parent.id, tenantId },
  });
  const pending = await prisma.askbIngestJob.count({
    where: { parentJobId: parent.id, tenantId, status: 'PENDING' },
  });
  const running = await prisma.askbIngestJob.count({
    where: { parentJobId: parent.id, tenantId, status: 'RUNNING' },
  });
  const completed = await prisma.askbIngestJob.count({
    where: { parentJobId: parent.id, tenantId, status: 'COMPLETED' },
  });

  console.log('\n=== CHILD JOB COUNTS ===', { totalChildren, pending, running, completed });

  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
