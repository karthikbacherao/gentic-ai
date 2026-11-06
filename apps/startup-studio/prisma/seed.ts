import { PrismaClient } from '../src/generated/prisma';
import { resolveAppTenantId } from '../src/lib/constants';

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

  await prisma.startupStudioEvent.createMany({
    data: [
      {
        tenantId,
        sessionId: 'seed-session-1',
        eventType: 'page_view',
        eventName: 'landing_view',
        path: '/',
        properties: { seeded: true },
      },
      {
        tenantId,
        sessionId: 'seed-session-1',
        eventType: 'cta_click',
        eventName: 'nav_priority_access',
        path: '/',
        properties: { seeded: true },
      },
      {
        tenantId,
        sessionId: 'seed-session-1',
        eventType: 'email_submit',
        eventName: 'hero_email_submit',
        path: '/',
        properties: { seeded: true },
      },
      {
        tenantId,
        sessionId: 'seed-session-1',
        eventType: 'survey_complete',
        eventName: 'qualifier_complete',
        path: '/',
        properties: { seeded: true },
      },
    ],
  });

  // eslint-disable-next-line no-console
  console.log(`Seeded ${samples.length} waitlist rows + funnel events for tenant ${tenantId}`);
  await prisma.$disconnect();
}

main().catch(async (error) => {
  // eslint-disable-next-line no-console
  console.error(error);
  process.exit(1);
});
