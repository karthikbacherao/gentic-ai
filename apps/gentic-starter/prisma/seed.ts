import { PrismaClient } from '../src/generated/prisma';
import { hashPassword } from '../src/lib/auth/password';
import { assertAppTenantConfig, getAppTenantId } from '../src/lib/db/config';
import { resolveDemoUserEmail, resolveDemoUserId, resolveDemoUserName, STARTER_DEFAULT_ROLE } from '../src/lib/constants';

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
  assertAppTenantConfig();
  const prisma = new PrismaClient({
    datasources: { db: { url: seedDatabaseUrl() } },
  });
  const tenantId = getAppTenantId();
  const email = resolveDemoUserEmail().toLowerCase();
  const password = process.env.STARTER_DEMO_PASSWORD?.trim() || 'demo-password';

  await prisma.starterUser.upsert({
    where: { tenantId_email: { tenantId, email } },
    create: {
      tenantId,
      userId: resolveDemoUserId(),
      email,
      name: resolveDemoUserName(),
      passwordHash: hashPassword(password),
      role: STARTER_DEFAULT_ROLE,
    },
    update: {
      name: resolveDemoUserName(),
      passwordHash: hashPassword(password),
      role: STARTER_DEFAULT_ROLE,
    },
  });

  // eslint-disable-next-line no-console
  console.log(`Seeded demo user ${email} for tenant ${tenantId}`);
  await prisma.$disconnect();
}

main().catch(async (error) => {
  // eslint-disable-next-line no-console
  console.error(error);
  process.exit(1);
});
