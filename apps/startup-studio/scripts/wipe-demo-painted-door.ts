/**
 * Wipe only Painted Door (6.3) data for the demo founder.
 * Keeps Stage 6.1 / 6.2 artifacts and facts; resets cursor to painted_door explainer
 * and re-locks MVP.
 */
import { PrismaClient } from '../src/generated/prisma';
import {
  resolveAppTenantId,
  resolveDemoUserEmail,
  resolveDemoUserId,
} from '../src/lib/constants';
import { emailHashLookupCandidates } from '../src/lib/crypto/email-hash';
import {
  PHASE6_MASTER_ARTIFACT_KEY,
  STAGE63_COPY_ARTIFACT_KEY,
  STAGE63_DEPLOY_ARTIFACT_KEY,
} from '../src/lib/pretotyping/artifacts/keys';

function databaseUrl(): string {
  const url = process.env.DIRECT_URL?.trim() || process.env.DATABASE_URL?.trim();
  if (!url) throw new Error('DATABASE_URL or DIRECT_URL is required.');
  return url;
}

async function resolveDemoUser(prisma: PrismaClient, tenantId: string) {
  const email = resolveDemoUserEmail().toLowerCase();
  const fallbackUserId = resolveDemoUserId();
  const byUserId = await prisma.startupStudioUser.findUnique({
    where: { tenantId_userId: { tenantId, userId: fallbackUserId } },
  });
  if (byUserId) return { userId: byUserId.userId, email };
  for (const emailHash of emailHashLookupCandidates(email)) {
    const byHash = await prisma.startupStudioUser.findUnique({
      where: { tenantId_emailHash: { tenantId, emailHash } },
    });
    if (byHash) return { userId: byHash.userId, email };
  }
  return { userId: fallbackUserId, email };
}

async function main() {
  const prisma = new PrismaClient({ datasources: { db: { url: databaseUrl() } } });
  const tenantId = resolveAppTenantId();
  const { userId, email } = await resolveDemoUser(prisma, tenantId);

  const artifactKeys = [
    STAGE63_COPY_ARTIFACT_KEY,
    STAGE63_DEPLOY_ARTIFACT_KEY,
    PHASE6_MASTER_ARTIFACT_KEY,
  ];

  const deleted = {
    artifacts: await prisma.founderStageArtifact.deleteMany({
      where: {
        tenantId,
        userId,
        artifactKey: { in: artifactKeys },
      },
    }),
    facts: await prisma.founderWorkspaceFact.deleteMany({
      where: {
        tenantId,
        userId,
        OR: [
          { factKey: { startsWith: 'pretotyping.copy.' } },
          { factKey: { startsWith: 'pretotyping.deploy.' } },
          { factKey: 'gate.phase7.unlocked' },
        ],
      },
    }),
    ingestIndexFacts: await prisma.founderWorkspaceFact.deleteMany({
      where: {
        tenantId,
        userId: 'ingest-index',
        factKey: { startsWith: 'pretotyping.ingest.' },
      },
    }),
    paintedDoorEvents: await prisma.startupStudioEvent.deleteMany({
      where: {
        tenantId,
        eventName: { startsWith: 'pretotyping_' },
      },
    }),
    paintedDoorWaitlist: await prisma.startupStudioWaitlist.deleteMany({
      where: {
        tenantId,
        source: 'painted_door',
      },
    }),
  };

  await prisma.founderStageProgress.updateMany({
    where: { tenantId, userId, stageId: 'pretotyping' },
    data: {
      status: 'active',
      currentStep: 'painted_door',
      currentScreen: 'explainer',
    },
  });
  await prisma.founderStageProgress.updateMany({
    where: { tenantId, userId, stageId: 'mvp' },
    data: { status: 'locked', currentStep: null, currentScreen: null },
  });

  // eslint-disable-next-line no-console
  console.log(
    `Wiped Painted Door (6.3 only) for ${tenantId} / ${userId} (${email})`,
    deleted,
  );
  await prisma.$disconnect();
}

main().catch(async (error) => {
  // eslint-disable-next-line no-console
  console.error(error);
  process.exit(1);
});
