/**
 * List INGEST_FILE jobs and artifacts for a tenant (production audit).
 * Usage: ASKABLE_AUDIT_ENV=production npx tsx scripts/audit-file-jobs-prod.ts <email>
 */
import path from 'path';
import { config } from 'dotenv';

const appRoot = path.join(__dirname, '..');
config({ path: path.join(appRoot, '.env') });
const envName = process.env.ASKABLE_AUDIT_ENV?.trim() || 'development';
config({ path: path.join(appRoot, `.env.${envName}`) });
process.env.PRISMA_REDIS_CACHE = 'false';
delete process.env.REDIS_URL;

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error('Usage: ASKABLE_AUDIT_ENV=production npx tsx scripts/audit-file-jobs-prod.ts <email>');
  process.exit(1);
}

async function main() {
  const { default: prisma } = await import('@repo/database');

  const roles = await prisma.askbUserRole.findMany({
    where: { email },
    orderBy: { updatedAt: 'desc' },
  });
  const tenantId = roles.find((r) => r.isActive)?.tenantId ?? roles[0]?.tenantId;
  if (!tenantId) {
    console.log('No tenant for', email);
    return;
  }

  console.log('Tenant:', tenantId);

  const fileJobs = await prisma.askbIngestJob.findMany({
    where: { tenantId, jobType: 'INGEST_FILE' },
    orderBy: { createdAt: 'desc' },
    take: 10,
  });
  console.log('\n=== INGEST_FILE JOBS ===');
  console.log(JSON.stringify(fileJobs, null, 2));

  const artifacts = await prisma.askbIngestArtifact.findMany({
    where: { tenantId },
    orderBy: { createdAt: 'desc' },
    take: 10,
    select: {
      id: true,
      fileName: true,
      createdAt: true,
      knowledgeCollectionId: true,
      contentHash: true,
    },
  });
  console.log('\n=== ARTIFACTS ===');
  console.log(JSON.stringify(artifacts, null, 2));

  const parentJobs = await prisma.askbIngestJob.findMany({
    where: { tenantId, parentJobId: null },
    orderBy: { createdAt: 'desc' },
    take: 15,
    select: { id: true, jobType: true, status: true, createdAt: true, payload: true },
  });
  console.log('\n=== PARENT JOBS (parentOnly list) ===');
  console.log(JSON.stringify(parentJobs, null, 2));

  await prisma.$disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
