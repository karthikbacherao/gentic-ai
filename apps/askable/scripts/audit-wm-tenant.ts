/**
 * WM definitions + instances for a tenant (prod audit).
 * Usage: ASKABLE_AUDIT_ENV=production npx tsx scripts/audit-wm-tenant.ts <tenantId>
 */
import path from 'path';
import { config } from 'dotenv';

const appRoot = path.join(__dirname, '..');
config({ path: path.join(appRoot, '.env') });
const envName = process.env.ASKABLE_AUDIT_ENV?.trim() || 'development';
config({ path: path.join(appRoot, `.env.${envName}`) });
process.env.PRISMA_REDIS_CACHE = 'false';
delete process.env.REDIS_URL;

const tenantIds = process.argv.slice(2).filter(Boolean);
if (tenantIds.length === 0) {
  console.error('Usage: npx tsx scripts/audit-wm-tenant.ts <tenantId> [tenantId2...]');
  process.exit(1);
}

async function main() {
  const { default: prisma } = await import('@repo/database');

  for (const tenantId of tenantIds) {
    const ingestDefs = await prisma.askableWmDefinition.findMany({
      where: { tenantId, definitionKey: { startsWith: 'knowledge.ingest' } },
      select: { definitionKey: true, definitionVersion: true, registrationSource: true },
      orderBy: { definitionKey: 'asc' },
    });
    const allDefs = await prisma.askableWmDefinition.count({ where: { tenantId } });
    const instances = await prisma.askableWmInstance.count({ where: { tenantId } });

    console.log(`\n=== ${tenantId} ===`);
    console.log('totalDefinitions:', allDefs, 'ingestDefinitions:', ingestDefs.length);
    console.log('ingestDefinitionKeys:', ingestDefs.map((d) => d.definitionKey).join(', ') || '(none)');
    console.log('wmInstances:', instances);
  }

  const ingestInstances = await prisma.askableWmInstance.findMany({
    where: { idempotencyKey: { startsWith: 'ingest:wm:' } },
    orderBy: { startedAt: 'desc' },
    take: 5,
    select: {
      tenantId: true,
      definitionKey: true,
      status: true,
      idempotencyKey: true,
      startedAt: true,
    },
  });
  console.log('\n=== RECENT INGEST WM (any tenant) ===');
  console.log(JSON.stringify(ingestInstances, null, 2));

  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
