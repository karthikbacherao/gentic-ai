import { PrismaClient } from '../src/generated/prisma';
import {
  APP_DEFAULT_ROLE,
  DASHBOARD_STAGE_IDS,
  resolveAppTenantId,
  resolveDemoPassword,
  resolveDemoUserEmail,
  resolveDemoUserId,
  resolveDemoUserName,
} from '../src/lib/constants';
import { hashPassword } from '../src/lib/auth/password';

function seedDatabaseUrl(): string {
  const directUrl = process.env.DIRECT_URL?.trim();
  const databaseUrl = process.env.DATABASE_URL?.trim();
  const url = directUrl || databaseUrl;
  if (!url) {
    throw new Error('DATABASE_URL or DIRECT_URL is required. Put credentials in .env or .env.local.');
  }
  return url;
}

async function main() {
  const prisma = new PrismaClient({
    datasources: { db: { url: seedDatabaseUrl() } },
  });
  const tenantId = resolveAppTenantId();
  const email = resolveDemoUserEmail().toLowerCase();
  const userId = resolveDemoUserId();

  const user = await prisma.startupStudioUser.upsert({
    where: { tenantId_email: { tenantId, email } },
    create: {
      tenantId,
      userId,
      email,
      name: resolveDemoUserName(),
      passwordHash: hashPassword(resolveDemoPassword()),
      role: APP_DEFAULT_ROLE,
    },
    update: {
      name: resolveDemoUserName(),
      passwordHash: hashPassword(resolveDemoPassword()),
      role: APP_DEFAULT_ROLE,
    },
  });

  // Reset progress to a clean Founder Fit start (upsert+empty update leaves stale steps).
  await prisma.founderStageProgress.deleteMany({
    where: { tenantId, userId: user.userId },
  });
  for (const stageId of DASHBOARD_STAGE_IDS) {
    await prisma.founderStageProgress.create({
      data: {
        tenantId,
        userId: user.userId,
        stageId,
        status: stageId === 'founder_fit' ? 'active' : 'locked',
        currentStep: stageId === 'founder_fit' ? 'profile' : null,
        currentScreen: stageId === 'founder_fit' ? 'explainer' : null,
      },
    });
  }

  const samples = [
    {
      email: 'technical.ideation@example.com',
      background: 'Technical',
      stage: 'Ideation',
      bottleneck: 'Customer Interviews',
    },
    {
      email: 'domain.validating@example.com',
      background: 'Domain Insider',
      stage: 'Validating Problem',
      bottleneck: 'Finding Initial Users',
    },
    {
      email: 'growth.mvp@example.com',
      background: 'Growth',
      stage: 'Building MVP',
      bottleneck: 'Scope Creep',
    },
    {
      email: 'serial.postlaunch@example.com',
      background: 'Serial Founder',
      stage: 'Post-Launch',
      bottleneck: 'Finding Initial Users',
    },
  ] as const;

  for (const sample of samples) {
    await prisma.startupStudioWaitlist.upsert({
      where: {
        tenantId_email: { tenantId, email: sample.email },
      },
      create: {
        tenantId,
        email: sample.email,
        status: 'qualified',
        background: sample.background,
        stage: sample.stage,
        bottleneck: sample.bottleneck,
        surveyCompletedAt: new Date(),
        source: 'seed',
        sessionId: `seed-${sample.email.split('@')[0]}`,
        metadata: { seeded: true },
      },
      update: {
        status: 'qualified',
        background: sample.background,
        stage: sample.stage,
        bottleneck: sample.bottleneck,
        surveyCompletedAt: new Date(),
        source: 'seed',
      },
    });
  }

  // eslint-disable-next-line no-console
  console.log(
    `Seeded demo user ${email} + stage progress + ${samples.length} waitlist rows for tenant ${tenantId}`,
  );
  await prisma.$disconnect();
}

main().catch(async (error) => {
  // eslint-disable-next-line no-console
  console.error(error);
  process.exit(1);
});
