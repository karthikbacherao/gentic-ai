/**
 * Wipe Phase 7.2 MVP Launch for the demo founder.
 * Clears homepage → build → progress → measure artifacts/facts/events.
 * Keeps Phase 7.1 MVP Scoping / Final PRD locked and unlocked for relaunch.
 */
import { PrismaClient } from '../src/generated/prisma';
import {
  resolveAppTenantId,
  resolveDemoUserEmail,
  resolveDemoUserId,
} from '../src/lib/constants';
import { emailHashLookupCandidates } from '../src/lib/crypto/email-hash';
import {
  MVP_LAUNCH_ARTIFACT_KEYS,
  MVP_LAUNCH_STAGE_ID,
} from '../src/lib/mvp-launch/artifacts/keys';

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
  const artifactKeys = Object.values(MVP_LAUNCH_ARTIFACT_KEYS);

  const deleted = {
    artifacts: await prisma.founderStageArtifact.deleteMany({
      where: {
        tenantId,
        userId,
        OR: [{ stageId: MVP_LAUNCH_STAGE_ID }, { artifactKey: { in: [...artifactKeys] } }],
      },
    }),
    facts: await prisma.founderWorkspaceFact.deleteMany({
      where: {
        tenantId,
        userId,
        OR: [
          { namespace: 'mvp_launch' },
          { factKey: { startsWith: 'mvp_launch.' } },
        ],
      },
    }),
    ingestIndexFacts: await prisma.founderWorkspaceFact.deleteMany({
      where: {
        tenantId,
        userId: 'ingest-index',
        factKey: { startsWith: 'mvp_launch.ingest.' },
      },
    }),
    mvpLaunchEvents: await prisma.startupStudioEvent.deleteMany({
      where: {
        tenantId,
        eventType: { in: ['mvp_page_view', 'mvp_signup', 'mvp_login'] },
      },
    }),
    workspaceEvents: await prisma.founderWorkspaceEvent.deleteMany({
      where: {
        tenantId,
        userId,
        eventType: {
          in: ['phase72_locked', 'mvp_launch_locked', 'soft_launch_baseline_locked'],
        },
      },
    }),
  };

  await prisma.founderStageProgress.updateMany({
    where: { tenantId, userId, stageId: MVP_LAUNCH_STAGE_ID },
    data: {
      status: 'active',
      currentStep: 'homepage',
      currentScreen: 'explainer',
    },
  });

  // eslint-disable-next-line no-console
  console.log(
    `Wiped MVP Launch (7.2) for ${tenantId} / ${userId} (${email}). Phase 7.1 left intact.`,
    deleted,
  );
  await prisma.$disconnect();
}

main().catch(async (error) => {
  // eslint-disable-next-line no-console
  console.error(error);
  process.exit(1);
});
