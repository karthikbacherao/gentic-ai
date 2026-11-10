import { PrismaClient } from '../src/generated/prisma';
import {
  resolveAppTenantId,
  resolveDemoUserEmail,
  resolveDemoUserId,
} from '../src/lib/constants';

function databaseUrl(): string {
  const url = process.env.DIRECT_URL?.trim() || process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error('DATABASE_URL or DIRECT_URL is required.');
  }
  return url;
}

async function main() {
  const prisma = new PrismaClient({
    datasources: { db: { url: databaseUrl() } },
  });
  const tenantId = resolveAppTenantId();
  const email = resolveDemoUserEmail().toLowerCase();
  const fallbackUserId = resolveDemoUserId();
  const user = await prisma.startupStudioUser.findUnique({
    where: { tenantId_email: { tenantId, email } },
  });
  const userId = user?.userId || fallbackUserId;

  const deleted = {
    events: await prisma.founderWorkspaceEvent.deleteMany({ where: { tenantId, userId } }),
    facts: await prisma.founderWorkspaceFact.deleteMany({ where: { tenantId, userId } }),
    artifacts: await prisma.founderStageArtifact.deleteMany({ where: { tenantId, userId } }),
    uploads: await prisma.founderUpload.deleteMany({ where: { tenantId, userId } }),
    progress: await prisma.founderStageProgress.deleteMany({ where: { tenantId, userId } }),
  };

  // eslint-disable-next-line no-console
  console.log(`Wiped Founder Fit data for ${tenantId} / ${userId} (${email})`, deleted);
  await prisma.$disconnect();
}

main().catch(async (error) => {
  // eslint-disable-next-line no-console
  console.error(error);
  process.exit(1);
});
