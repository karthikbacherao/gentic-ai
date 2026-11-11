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

  const artifactKeys = [
    'ideation_boundary_spec',
    'ideation_framework_selection',
    'ideation_raw_problem_backlog',
    'ideation_problem_triage',
    'phase_2_master_memory',
  ];

  const deleted = {
    researchJobs: await prisma.ideationResearchJob.deleteMany({ where: { tenantId, userId } }),
    artifacts: await prisma.founderStageArtifact.deleteMany({
      where: { tenantId, userId, artifactKey: { in: artifactKeys } },
    }),
    facts: await prisma.founderWorkspaceFact.deleteMany({
      where: {
        tenantId,
        userId,
        OR: [
          { namespace: 'ideation' },
          { factKey: { startsWith: 'ideation.' } },
          { factKey: { startsWith: 'gate.phase3.' } },
          { factKey: 'gate.validation_unlocked' },
        ],
      },
    }),
    events: await prisma.founderWorkspaceEvent.deleteMany({
      where: { tenantId, userId, eventType: { in: ['phase2_locked'] } },
    }),
  };

  // Keep Phase 1; reset Ideation to start and re-lock Validation.
  await prisma.founderStageProgress.updateMany({
    where: { tenantId, userId, stageId: 'ideation' },
    data: { status: 'active', currentStep: 'boundary', currentScreen: 'explainer' },
  });
  await prisma.founderStageProgress.updateMany({
    where: { tenantId, userId, stageId: 'validation' },
    data: { status: 'locked', currentStep: null, currentScreen: null },
  });

  // eslint-disable-next-line no-console
  console.log(`Wiped Ideation data for ${tenantId} / ${userId} (${email})`, deleted);
  await prisma.$disconnect();
}

main().catch(async (error) => {
  // eslint-disable-next-line no-console
  console.error(error);
  process.exit(1);
});
