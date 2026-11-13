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
import {
  encodeJsonForStorage,
  encodeNullableStringForStorage,
  encodeStringForStorage,
  normalizeEmail,
} from '../src/lib/crypto';
import { resolveEmailHash } from '../src/lib/crypto/email-hash';
import { userFieldCtx, waitlistFieldCtx } from '../src/lib/crypto/field-contexts';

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
  const email = normalizeEmail(resolveDemoUserEmail());
  const userId = resolveDemoUserId();
  const emailHash = resolveEmailHash(email);
  const name = resolveDemoUserName();

  const user = await prisma.startupStudioUser.upsert({
    where: { tenantId_emailHash: { tenantId, emailHash } },
    create: {
      tenantId,
      userId,
      email: encodeStringForStorage(email, userFieldCtx(tenantId, userId, 'email')),
      emailHash,
      name: encodeStringForStorage(name, userFieldCtx(tenantId, userId, 'name')),
      passwordHash: hashPassword(resolveDemoPassword()),
      role: APP_DEFAULT_ROLE,
    },
    update: {
      email: encodeStringForStorage(email, userFieldCtx(tenantId, userId, 'email')),
      name: encodeStringForStorage(name, userFieldCtx(tenantId, userId, 'name')),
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
    const sampleEmail = normalizeEmail(sample.email);
    const sampleHash = resolveEmailHash(sampleEmail);
    const wctx = (column: 'email' | 'background' | 'stage' | 'bottleneck' | 'metadata') =>
      waitlistFieldCtx(tenantId, sampleHash, column);

    await prisma.startupStudioWaitlist.upsert({
      where: {
        tenantId_emailHash: { tenantId, emailHash: sampleHash },
      },
      create: {
        tenantId,
        email: encodeStringForStorage(sampleEmail, wctx('email')),
        emailHash: sampleHash,
        status: 'qualified',
        background: encodeNullableStringForStorage(sample.background, wctx('background')),
        stage: encodeNullableStringForStorage(sample.stage, wctx('stage')),
        bottleneck: encodeNullableStringForStorage(sample.bottleneck, wctx('bottleneck')),
        surveyCompletedAt: new Date(),
        source: 'seed',
        sessionId: `seed-${sampleEmail.split('@')[0]}`,
        metadata: encodeJsonForStorage({ seeded: true }, wctx('metadata')) as object,
      },
      update: {
        status: 'qualified',
        email: encodeStringForStorage(sampleEmail, wctx('email')),
        background: encodeNullableStringForStorage(sample.background, wctx('background')),
        stage: encodeNullableStringForStorage(sample.stage, wctx('stage')),
        bottleneck: encodeNullableStringForStorage(sample.bottleneck, wctx('bottleneck')),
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
