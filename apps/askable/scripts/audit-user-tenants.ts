/**
 * Audit Askable tenant consistency for a user email (dev DB via .env.development).
 * Usage: npx tsx scripts/audit-user-tenants.ts [email]
 */

import path from 'path';
import { config } from 'dotenv';

config({ path: path.join(__dirname, '..', '.env') });
config({ path: path.join(__dirname, '..', '.env.development') });

const email = (process.argv[2] || 'business@gentic.in').trim().toLowerCase();

async function main() {
  const { default: prisma } = await import('@repo/database');

  const user = await prisma.user.findUnique({ where: { email } });
  console.log('=== USER ===');
  console.log(JSON.stringify(user, null, 2));

  const roles = await prisma.askbUserRole.findMany({
    where: { email },
    orderBy: { updatedAt: 'desc' },
  });
  console.log('\n=== ASKB USER ROLES ===');
  console.log(JSON.stringify(roles, null, 2));

  if (!user) {
    console.log('\nNo User row for', email);
    return;
  }

  const personalId = `askable-${user.id}`;
  console.log('\n=== PERSONAL DEFAULT TENANT ===', personalId);

  const agents = await prisma.askbAgent.findMany({
    where: { userId: user.id },
    select: { id: true, tenantId: true, name: true, status: true, type: true },
    orderBy: { updatedAt: 'desc' },
  });
  console.log('\n=== AGENTS ===');
  console.log(JSON.stringify(agents, null, 2));

  const bindings = await prisma.askbSourceBinding.findMany({
    where: { userId: user.id },
    select: { id: true, tenantId: true, canonicalUrl: true, status: true, knowledgeCollectionId: true },
    orderBy: { updatedAt: 'desc' },
  });
  console.log('\n=== SOURCE BINDINGS ===');
  console.log(JSON.stringify(bindings, null, 2));

  const tenantIds = [
    ...new Set([
      ...roles.map((r) => r.tenantId),
      ...agents.map((a) => a.tenantId),
      ...bindings.map((b) => b.tenantId),
      personalId,
    ]),
  ].sort();

  console.log('\n=== TENANT IDS (union) ===', tenantIds);

  for (const tid of tenantIds) {
    const counts = {
      integrationConnections: await prisma.integrationConnection.count({ where: { tenantId: tid } }),
      integrationProfiles: await prisma.integrationProfile.count({ where: { tenantId: tid } }),
      knowledgeCollections: await prisma.askbKnowledgeCollection.count({ where: { tenantId: tid } }),
      ingestJobs: await prisma.askbIngestJob.count({ where: { tenantId: tid } }),
      workflows: await prisma.workflow.count({ where: { tenantId: tid } }),
      agentsForUser: await prisma.askbAgent.count({ where: { tenantId: tid, userId: user.id } }),
      bindingsForUser: await prisma.askbSourceBinding.count({ where: { tenantId: tid, userId: user.id } }),
      roleRows: roles.filter((r) => r.tenantId === tid).length,
    };
    console.log(`TENANT ${tid}`, counts);
  }

  const activeRole = roles.find((r) => r.isActive);
  if (activeRole) {
    console.log('\n=== ACTIVE TENANT ===', activeRole.tenantId);
    const missingPersonal =
      activeRole.tenantId !== personalId &&
      !bindings.some((b) => b.tenantId === activeRole.tenantId) &&
      !agents.some((a) => a.tenantId === activeRole.tenantId);
    if (missingPersonal) {
      console.log('WARN: Active tenant has no agents/bindings for this user (may be deleted/orphan role).');
    }
  }

  const orphanRoles = roles.filter(
    (r) =>
      r.tenantId !== personalId &&
      !agents.some((a) => a.tenantId === r.tenantId) &&
      !bindings.some((b) => b.tenantId === r.tenantId),
  );
  if (orphanRoles.length > 0) {
    console.log('\n=== ORPHAN ROLE ROWS (tenant has no agents/bindings) ===');
    console.log(JSON.stringify(orphanRoles, null, 2));
  }

  const intP1Connections = await prisma.integrationConnection.findMany({
    where: { tenantId: { startsWith: 'intP1' } },
    select: { id: true, tenantId: true, displayName: true, status: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
    take: 20,
  });
  console.log('\n=== REMAINING intP1_* INTEGRATION CONNECTIONS (global) ===');
  console.log(JSON.stringify(intP1Connections, null, 2));

  const userScopedIntP1 = await prisma.askbAgent.findMany({
    where: { userId: user.id, tenantId: { startsWith: 'intP1' } },
    select: { id: true, tenantId: true, name: true },
  });
  console.log('\n=== intP1 AGENTS FOR USER ===');
  console.log(JSON.stringify(userScopedIntP1, null, 2));

  const collections = await prisma.askbKnowledgeCollection.findMany({
    where: { tenantId: { in: tenantIds } },
    select: { id: true, tenantId: true, name: true, status: true },
  });
  console.log('\n=== KNOWLEDGE COLLECTIONS ON USER TENANTS ===');
  console.log(JSON.stringify(collections, null, 2));

  for (const binding of bindings) {
    const col = await prisma.askbKnowledgeCollection.findUnique({
      where: { id: binding.knowledgeCollectionId },
      select: { id: true, tenantId: true, name: true, status: true },
    });
    if (!col) {
      console.log(`WARN: Binding ${binding.id} references missing collection ${binding.knowledgeCollectionId}`);
    } else if (col.tenantId !== binding.tenantId) {
      console.log(`WARN: Binding ${binding.id} tenant ${binding.tenantId} != collection tenant ${col.tenantId}`);
    }
  }

  const intP1Tenant = 'intP1_b78d3674cc02';
  const intP1Detail = {
    connections: await prisma.integrationConnection.count({ where: { tenantId: intP1Tenant } }),
    profiles: await prisma.integrationProfile.count({ where: { tenantId: intP1Tenant } }),
    opConfigs: await prisma.integrationProfileOpConfig.count({ where: { tenantId: intP1Tenant } }),
    auditEvents: await prisma.integrationAuditEvent.count({ where: { tenantId: intP1Tenant } }),
    rolesForEmail: await prisma.askbUserRole.count({ where: { email, tenantId: intP1Tenant } }),
  };
  console.log(`\n=== GLOBAL intP1 TENANT ${intP1Tenant} ===`, intP1Detail);

  const recentAudits = await prisma.integrationAuditEvent.findMany({
    where: { tenantId: { startsWith: 'intP1' } },
    select: { tenantId: true, opId: true, outcome: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
    take: 10,
  });
  console.log('\n=== RECENT intP1 AUDIT EVENTS ===');
  console.log(JSON.stringify(recentAudits, null, 2));

  await prisma.$disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
