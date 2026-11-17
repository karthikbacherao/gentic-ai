import { PrismaClient } from '../src/generated/prisma';
import {
  resolveAppTenantId,
  resolveDemoUserEmail,
  resolveDemoUserId,
} from '../src/lib/constants';
import { emailHashLookupCandidates } from '../src/lib/crypto/email-hash';
import { MVP_ARTIFACT_KEYS } from '../src/lib/mvp/artifacts/keys';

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

/**
 * Clears Phase 7.1 MVP Scoping / Final PRD drafts + locks for the demo account
 * so Boundary → Candidates → Refine → Final PRD can be re-demoed.
 * Leaves Phase 6 Pretotyping locked/complete and resets MVP to active.
 */
async function main() {
  const prisma = new PrismaClient({ datasources: { db: { url: databaseUrl() } } });
  const tenantId = resolveAppTenantId();
  const { userId, email } = await resolveDemoUser(prisma, tenantId);
  const artifactKeys = Object.values(MVP_ARTIFACT_KEYS);

  const deleted = {
    artifacts: await prisma.founderStageArtifact.deleteMany({
      where: {
        tenantId,
        userId,
        OR: [{ stageId: 'mvp' }, { artifactKey: { in: [...artifactKeys] } }],
      },
    }),
    facts: await prisma.founderWorkspaceFact.deleteMany({
      where: {
        tenantId,
        userId,
        OR: [
          { namespace: 'mvp' },
          { factKey: { startsWith: 'mvp.' } },
          { factKey: 'gate.soft_launch.unlocked' },
          { factKey: 'gate.phase72.unlocked' },
        ],
      },
    }),
    events: await prisma.founderWorkspaceEvent.deleteMany({
      where: {
        tenantId,
        userId,
        eventType: {
          in: ['phase71_locked', 'mvp_locked', 'mvp_prd_locked', 'soft_launch_unlocked'],
        },
      },
    }),
  };

  await prisma.founderStageProgress.updateMany({
    where: { tenantId, userId, stageId: 'mvp' },
    data: {
      status: 'active',
      currentStep: 'boundary',
      currentScreen: 'explainer',
    },
  });

  // eslint-disable-next-line no-console
  console.log(`Wiped MVP Scoping / Final PRD data for ${tenantId} / ${userId} (${email})`, deleted);
  await prisma.$disconnect();
}

main().catch(async (error) => {
  // eslint-disable-next-line no-console
  console.error(error);
  process.exit(1);
});
