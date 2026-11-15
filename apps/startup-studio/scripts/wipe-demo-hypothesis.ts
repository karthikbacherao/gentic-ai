import { PrismaClient } from '../src/generated/prisma';
import {
  resolveAppTenantId,
  resolveDemoUserEmail,
  resolveDemoUserId,
} from '../src/lib/constants';
import { emailHashLookupCandidates } from '../src/lib/crypto/email-hash';
import { HYPOTHESIS_ARTIFACT_KEYS } from '../src/lib/hypothesis/artifacts/keys';

function databaseUrl(): string {
  const url = process.env.DIRECT_URL?.trim() || process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error('DATABASE_URL or DIRECT_URL is required.');
  }
  return url;
}

async function resolveDemoUser(
  prisma: PrismaClient,
  tenantId: string,
): Promise<{ userId: string; email: string }> {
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

/**
 * Clears Phase 5 Hypothesis drafts/locks for the demo account so a different
 * pathway can be exercised. Leaves Phase 4 Problem Validation intact and
 * re-locks Pretotyping.
 */
async function main() {
  const prisma = new PrismaClient({
    datasources: { db: { url: databaseUrl() } },
  });
  const tenantId = resolveAppTenantId();
  const { userId, email } = await resolveDemoUser(prisma, tenantId);

  const artifactKeys = Object.values(HYPOTHESIS_ARTIFACT_KEYS);

  const deleted = {
    artifacts: await prisma.founderStageArtifact.deleteMany({
      where: {
        tenantId,
        userId,
        OR: [{ stageId: 'hypothesis' }, { artifactKey: { in: artifactKeys } }],
      },
    }),
    facts: await prisma.founderWorkspaceFact.deleteMany({
      where: {
        tenantId,
        userId,
        OR: [
          { namespace: 'hypothesis' },
          { factKey: { startsWith: 'hypothesis.' } },
          { factKey: 'gate.phase6.unlocked' },
          { factKey: 'gate.lock_ide_tab' },
        ],
      },
    }),
    events: await prisma.founderWorkspaceEvent.deleteMany({
      where: {
        tenantId,
        userId,
        eventType: { in: ['phase5_locked', 'hypothesis_locked'] },
      },
    }),
  };

  await prisma.founderStageProgress.updateMany({
    where: { tenantId, userId, stageId: 'hypothesis' },
    data: {
      status: 'active',
      currentStep: 'formulation',
      currentScreen: 'explainer',
    },
  });
  await prisma.founderStageProgress.updateMany({
    where: { tenantId, userId, stageId: 'pretotyping' },
    data: { status: 'locked', currentStep: null, currentScreen: null },
  });

  // eslint-disable-next-line no-console
  console.log(`Wiped Hypothesis data for ${tenantId} / ${userId} (${email})`, deleted);
  await prisma.$disconnect();
}

main().catch(async (error) => {
  // eslint-disable-next-line no-console
  console.error(error);
  process.exit(1);
});
