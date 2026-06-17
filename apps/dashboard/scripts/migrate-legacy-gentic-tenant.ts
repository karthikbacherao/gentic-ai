/**
 * Optional one-off migration: copy rows from legacy shared tenant `gentic` into
 * `gentic-{ownerUserId}` for a designated operator user.
 *
 * Usage (dry run):
 *   npx dotenv-cli -e apps/dashboard/.env.development -- npx tsx apps/dashboard/scripts/migrate-legacy-gentic-tenant.ts --email owner@example.com
 *
 * Apply:
 *   ... --apply
 */
import prisma from '@repo/database';
import { LEGACY_GENTIC_TENANT_ID } from '../src/lib/gentic/constants';
import { genticTenantIdForUser } from '../src/lib/gentic/tenant';

const APPLY = process.argv.includes('--apply');
const emailFlag = process.argv.find((arg) => arg.startsWith('--email'));
const email = (
  emailFlag?.includes('=') ? emailFlag.split('=')[1] : process.argv[process.argv.indexOf('--email') + 1]
)?.trim().toLowerCase();

async function main() {
  if (!email) {
    throw new Error('Pass --email owner@example.com');
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    throw new Error(`User not found: ${email}`);
  }

  const targetTenantId = genticTenantIdForUser(user.id);
  const sourceTenantId = LEGACY_GENTIC_TENANT_ID;

  const [agents, collections, roles] = await Promise.all([
    prisma.askbAgent.count({ where: { tenantId: sourceTenantId } }),
    prisma.askbKnowledgeCollection.count({ where: { tenantId: sourceTenantId } }),
    prisma.askbUserRole.count({ where: { tenantId: sourceTenantId } }),
  ]);

  console.log(`Legacy tenant ${sourceTenantId}: agents=${agents}, collections=${collections}, roles=${roles}`);
  console.log(`Target tenant ${targetTenantId} for ${email}`);

  if (!APPLY) {
    console.log('Dry run only. Re-run with --apply to copy agents and collections.');
    return;
  }

  const legacyAgents = await prisma.askbAgent.findMany({ where: { tenantId: sourceTenantId } });
  for (const row of legacyAgents) {
    const exists = await prisma.askbAgent.findFirst({
      where: { tenantId: targetTenantId, name: row.name },
    });
    if (exists) continue;
    await prisma.askbAgent.create({
      data: {
        name: row.name,
        tenantId: targetTenantId,
        userId: user.id,
        type: row.type,
        status: row.status,
        configuration: row.configuration ?? {},
        knowledgeSourceIds: row.knowledgeSourceIds,
      },
    });
  }

  const legacyCollections = await prisma.askbKnowledgeCollection.findMany({
    where: { tenantId: sourceTenantId },
  });
  for (const row of legacyCollections) {
    const exists = await prisma.askbKnowledgeCollection.findFirst({
      where: { tenantId: targetTenantId, key: row.key },
    });
    if (exists) continue;
    await prisma.askbKnowledgeCollection.create({
      data: {
        tenantId: targetTenantId,
        userId: user.id,
        key: row.key,
        name: row.name,
        status: row.status,
        crawlMode: row.crawlMode,
        maxPages: row.maxPages,
        isDefault: row.isDefault,
      },
    });
  }

  console.log('Migration apply complete.');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
