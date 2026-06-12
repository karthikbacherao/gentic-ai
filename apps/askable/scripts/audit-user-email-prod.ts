/**
 * Production audit by email (roles, tenant, latest crawl job).
 * Usage: ASKABLE_AUDIT_ENV=production npx tsx scripts/audit-user-email-prod.ts <email>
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

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error('Usage: ASKABLE_AUDIT_ENV=production npx tsx scripts/audit-user-email-prod.ts <email>');
  process.exit(1);
}

async function main() {
  const { default: prisma } = await import('@repo/database');

  const user = await prisma.user.findUnique({ where: { email } });
  const roles = await prisma.askbUserRole.findMany({
    where: { email },
    orderBy: { updatedAt: 'desc' },
  });
  const active = roles.find((r) => r.isActive);
  const tenantId =
    active?.tenantId ??
    roles[0]?.tenantId ??
    (user ? `askable-${user.id}` : null);

  console.log('=== USER ===');
  console.log(JSON.stringify(user, null, 2));
  console.log('\n=== ROLES ===');
  console.log(JSON.stringify(roles, null, 2));
  console.log('\n=== RESOLVED TENANT ===', tenantId);

  if (!tenantId) {
    await prisma.$disconnect();
    return;
  }

  const tenant = await prisma.askbTenant.findUnique({ where: { tenantId } });
  console.log('\n=== TENANT META ===');
  console.log(JSON.stringify(tenant, null, 2));

  const job = await prisma.askbIngestJob.findFirst({
    where: { tenantId, jobType: 'INGEST_SITE_CRAWL' },
    orderBy: { createdAt: 'desc' },
    include: {
      crawlCheckpoint: true,
      childJobs: { orderBy: { createdAt: 'asc' }, take: 30 },
    },
  });

  console.log('\n=== LATEST SITE CRAWL ===');
  if (!job) {
    console.log('No crawl job');
  } else {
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
          checkpoint: job.crawlCheckpoint,
          childJobs: job.childJobs.map((c) => ({
            id: c.id,
            status: c.status,
            errorMessage: c.errorMessage,
            completedAt: c.completedAt,
            payload: c.payload,
          })),
        },
        null,
        2,
      ),
    );
  }

  const failedJobs = await prisma.askbIngestJob.findMany({
    where: { tenantId, status: 'FAILED' },
    orderBy: { createdAt: 'desc' },
    take: 5,
    select: {
      id: true,
      jobType: true,
      status: true,
      errorMessage: true,
      parentJobId: true,
      createdAt: true,
      payload: true,
    },
  });
  console.log('\n=== RECENT FAILED JOBS ===');
  console.log(JSON.stringify(failedJobs, null, 2));

  await prisma.$disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
