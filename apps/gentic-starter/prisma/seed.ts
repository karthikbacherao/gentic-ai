import { PrismaClient } from '../src/generated/prisma';
import { hashPassword, verifyPassword } from '../src/lib/auth/password';
import { assertAppTenantConfig, getAppTenantId } from '../src/lib/db/config';
import {
  resolveDemoUserEmail,
  resolveDemoUserId,
  resolveDemoUserName,
  resolveDemoUserPassword,
  STARTER_DEFAULT_ROLE,
} from '../src/lib/constants';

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
  const password = resolveDemoUserPassword();

  const passwordHash = hashPassword(password);
  await prisma.starterUser.upsert({
    where: { tenantId_email: { tenantId, email } },
    create: {
      tenantId,
      userId: resolveDemoUserId(),
      email,
      name: resolveDemoUserName(),
      passwordHash,
      role: STARTER_DEFAULT_ROLE,
    },
    update: {
      name: resolveDemoUserName(),
      passwordHash,
      role: STARTER_DEFAULT_ROLE,
    },
  });

  const stored = await prisma.starterUser.findUnique({
    where: { tenantId_email: { tenantId, email } },
  });
  if (!stored || !verifyPassword(password, stored.passwordHash)) {
    throw new Error(
      `Demo seed verification failed for ${email} — stored hash does not verify with hashPassword/verifyPassword. ` +
        `Do not invent a custom scrypt helper.`,
    );
  }

  // eslint-disable-next-line no-console
  console.log(`Seeded demo user ${email} for tenant ${tenantId}`);
  await prisma.$disconnect();
}

main().catch(async (error) => {
  // eslint-disable-next-line no-console
  console.error(error);
  process.exit(1);
});
