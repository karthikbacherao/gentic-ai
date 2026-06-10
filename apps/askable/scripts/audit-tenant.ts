/**
 * Audit all rows for an Askable tenantId.
 *
 * Usage:
 *   ASKABLE_AUDIT_ENV=production npx tsx scripts/audit-tenant.ts <tenantId>
 *   ASKABLE_AUDIT_ENV=production npx tsx scripts/audit-tenant.ts <tenantId> --fix
 *   npx tsx scripts/audit-tenant.ts <tenantId>   # uses .env.development
 *
 * Options:
 *   --fix              Recreate a missing dashboard agent when bindings/collections exist
 *   --agent-id <id>    Agent id to upsert (default: askable-dashboard-1)
 *   --yes              Required with --fix when ASKABLE_AUDIT_ENV=production
 */

import path from 'path';
import { config } from 'dotenv';

const appRoot = path.join(__dirname, '..');
config({ path: path.join(appRoot, '.env') });

const envName = process.env.ASKABLE_AUDIT_ENV?.trim() || 'development';
config({ path: path.join(appRoot, `.env.${envName}`) });
// Local audit scripts should not depend on VPC Redis from production env files.
process.env.PRISMA_REDIS_CACHE = 'false';
delete process.env.REDIS_URL;
delete process.env.ASKABLE_AGENT_MEM_REDIS_URL;

const args = process.argv.slice(2);
const fix = args.includes('--fix');
const yes = args.includes('--yes');
const agentIdFlagIdx = args.indexOf('--agent-id');
const agentId =
  agentIdFlagIdx >= 0 && args[agentIdFlagIdx + 1]
    ? args[agentIdFlagIdx + 1].trim()
    : 'askable-dashboard-1';
const tenantId = args.find((a) => !a.startsWith('--') && a !== agentId)?.trim();

if (!tenantId) {
  console.error(
    'Usage: ASKABLE_AUDIT_ENV=production npx tsx scripts/audit-tenant.ts <tenantId> [--fix] [--yes] [--agent-id <id>]',
  );
  process.exit(1);
}

const inferredUserId = tenantId.startsWith('askable-') ? tenantId.slice('askable-'.length) : null;

type BindingRow = {
  id: string;
  userId: string;
  canonicalUrl: string | null;
  status: string;
  knowledgeCollectionId: string;
};

function domainFromUrl(url: string | null | undefined): string | null {
  if (!url?.trim()) return null;
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return null;
  }
}

function buildAgentConfiguration(input: {
  tenantId: string;
  userId: string;
  knowledgeCollectionId: string;
  allowedDomains: string[];
}) {
  return {
    systemPrompt:
      'You are Askable, a helpful AI assistant for businesses. Answer clearly and professionally.',
    languageCode: 'en-IN',
    knowledgeCollectionId: input.knowledgeCollectionId,
    knowledgeGraphTenantId: input.tenantId,
    knowledgeGraphUserId: input.userId,
    allowedDomains: input.allowedDomains,
    configurationVersion: 1,
  };
}

async function recreateMissingAgent(
  prisma: Awaited<typeof import('@repo/database')>['default'],
  input: {
    tenantId: string;
    userId: string;
    agentId: string;
    bindings: BindingRow[];
    collections: Array<{ id: string }>;
  },
) {
  const activeBinding =
    input.bindings.find((b) => b.status === 'active') ?? input.bindings[0];
  const knowledgeCollectionId =
    activeBinding?.knowledgeCollectionId ?? input.collections[0]?.id;

  if (!knowledgeCollectionId) {
    throw new Error('Cannot fix: no knowledge collection found for tenant.');
  }

  const domains = new Set<string>();
  for (const binding of input.bindings) {
    const host = domainFromUrl(binding.canonicalUrl);
    if (host) domains.add(host);
  }
  if (domains.size === 0) {
    domains.add('askable.gentic.in');
  }

  const configuration = buildAgentConfiguration({
    tenantId: input.tenantId,
    userId: input.userId,
    knowledgeCollectionId,
    allowedDomains: [...domains],
  });

  const agent = await prisma.askbAgent.upsert({
    where: { id: input.agentId },
    create: {
      id: input.agentId,
      tenantId: input.tenantId,
      userId: input.userId,
      name: 'Askable',
      type: 'qna',
      status: 'active',
      knowledgeSourceIds: [],
      configuration,
    },
    update: {
      tenantId: input.tenantId,
      userId: input.userId,
      name: 'Askable',
      type: 'qna',
      status: 'active',
      knowledgeSourceIds: [],
      configuration,
    },
    select: {
      id: true,
      tenantId: true,
      userId: true,
      name: true,
      type: true,
      status: true,
      configuration: true,
      updatedAt: true,
    },
  });

  return agent;
}

async function main() {
  const { default: prisma } = await import('@repo/database');

  console.log(`=== TENANT AUDIT ===`);
  console.log({ tenantId, env: envName, inferredUserId, fix, agentId });

  const roles = await prisma.askbUserRole.findMany({
    where: { tenantId },
    orderBy: { updatedAt: 'desc' },
  });
  console.log('\n=== ASKB USER ROLES ===');
  console.log(JSON.stringify(roles, null, 2));

  const usersById = inferredUserId
    ? await prisma.user.findUnique({ where: { id: inferredUserId } })
    : null;
  if (usersById) {
    console.log('\n=== USER (from personal tenant id) ===');
    console.log(JSON.stringify(usersById, null, 2));
  }

  const emails = [...new Set(roles.map((r) => r.email))];
  for (const email of emails) {
    const user = await prisma.user.findUnique({ where: { email } });
    console.log(`\n=== USER for role email ${email} ===`);
    console.log(JSON.stringify(user, null, 2));
  }

  let agents = await prisma.askbAgent.findMany({
    where: { tenantId },
    select: { id: true, userId: true, name: true, status: true, type: true, updatedAt: true },
    orderBy: { updatedAt: 'desc' },
  });
  console.log('\n=== AGENTS ===');
  console.log(JSON.stringify(agents, null, 2));

  const bindings = await prisma.askbSourceBinding.findMany({
    where: { tenantId },
    select: {
      id: true,
      userId: true,
      canonicalUrl: true,
      status: true,
      knowledgeCollectionId: true,
      updatedAt: true,
    },
    orderBy: { updatedAt: 'desc' },
  });
  console.log('\n=== SOURCE BINDINGS ===');
  console.log(JSON.stringify(bindings, null, 2));

  const collections = await prisma.askbKnowledgeCollection.findMany({
    where: { tenantId },
    select: { id: true, name: true, status: true, userId: true, updatedAt: true },
    orderBy: { updatedAt: 'desc' },
  });
  console.log('\n=== KNOWLEDGE COLLECTIONS ===');
  console.log(JSON.stringify(collections, null, 2));

  const counts = {
    ingestJobs: await prisma.askbIngestJob.count({ where: { tenantId } }),
    ingestArtifacts: await prisma.askbIngestArtifact.count({ where: { tenantId } }),
    discoveredUrls: await prisma.askbDiscoveredUrl.count({ where: { tenantId } }),
    workflows: await prisma.workflow.count({ where: { tenantId } }),
    integrationConnections: await prisma.integrationConnection.count({ where: { tenantId } }),
    integrationProfiles: await prisma.integrationProfile.count({ where: { tenantId } }),
    integrationOpConfigs: await prisma.integrationProfileOpConfig.count({ where: { tenantId } }),
    integrationAuditEvents: await prisma.integrationAuditEvent.count({ where: { tenantId } }),
    knowledgePublications: await prisma.askbKnowledgePublication.count({ where: { tenantId } }).catch(() => -1),
    queryTraces: await prisma.askbKnowledgeQueryTrace.count({ where: { tenantId } }).catch(() => -1),
  };
  console.log('\n=== ROW COUNTS ===');
  console.log(counts);

  const connections = await prisma.integrationConnection.findMany({
    where: { tenantId },
    select: { id: true, vendor: true, displayName: true, status: true, createdAt: true },
  });
  if (connections.length > 0) {
    console.log('\n=== INTEGRATION CONNECTIONS ===');
    console.log(JSON.stringify(connections, null, 2));
  }

  const ingestJobs = await prisma.askbIngestJob.findMany({
    where: { tenantId },
    select: { id: true, status: true, userId: true, sourceBindingId: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
    take: 10,
  });
  if (ingestJobs.length > 0) {
    console.log('\n=== RECENT INGEST JOBS ===');
    console.log(JSON.stringify(ingestJobs, null, 2));
  }

  const warnings: string[] = [];
  const canFixMissingAgent = agents.length === 0 && (bindings.length > 0 || collections.length > 0);

  if (roles.length === 0) {
    warnings.push('No AskbUserRole rows for this tenantId.');
  }
  if (!roles.some((r) => r.isActive) && roles.length > 0) {
    warnings.push('No active AskbUserRole for this tenantId.');
  }
  if (agents.length === 0 && bindings.length === 0 && collections.length === 0) {
    warnings.push('Tenant has no agents, bindings, or knowledge collections.');
  }
  if (connections.length > 0 && counts.integrationProfiles === 0) {
    warnings.push('Integration connection(s) exist but no integration profiles (partial delete?).');
  }

  for (const binding of bindings) {
    const col = await prisma.askbKnowledgeCollection.findUnique({
      where: { id: binding.knowledgeCollectionId },
      select: { id: true, tenantId: true },
    });
    if (!col) {
      warnings.push(`Binding ${binding.id} references missing collection ${binding.knowledgeCollectionId}`);
    } else if (col.tenantId !== tenantId) {
      warnings.push(`Binding ${binding.id} collection tenant mismatch: ${col.tenantId}`);
    }
  }

  const activeRole = roles.find((r) => r.isActive);
  if (activeRole && agents.length > 0 && !agents.some((a) => a.tenantId === tenantId)) {
    warnings.push('Agents exist but none on this tenantId (unexpected).');
  }
  if (canFixMissingAgent) {
    warnings.push('Bindings exist but no agents on this tenant.');
  }

  if (warnings.length > 0) {
    console.log('\n=== WARNINGS ===');
    for (const w of warnings) console.log('-', w);
  } else {
    console.log('\n=== WARNINGS === none');
  }

  if (canFixMissingAgent) {
    const userId =
      inferredUserId ??
      bindings[0]?.userId ??
      collections[0]?.userId ??
      usersById?.id ??
      null;

    if (!userId) {
      console.log('\n=== FIX === skipped (could not resolve userId)');
    } else if (!fix) {
      console.log('\n=== FIX (dry-run) ===');
      console.log(
        `Would upsert agent "${agentId}" for tenant ${tenantId}, user ${userId}, collection ${
          bindings[0]?.knowledgeCollectionId ?? collections[0]?.id
        }. Re-run with --fix${envName === 'production' ? ' --yes' : ''}.`,
      );
    } else if (envName === 'production' && !yes) {
      console.log('\n=== FIX === blocked — production requires --yes');
      process.exit(2);
    } else {
      console.log('\n=== FIX === recreating missing agent...');
      const created = await recreateMissingAgent(prisma, {
        tenantId,
        userId,
        agentId,
        bindings,
        collections,
      });
      console.log(JSON.stringify(created, null, 2));

      agents = await prisma.askbAgent.findMany({
        where: { tenantId },
        select: { id: true, userId: true, name: true, status: true, type: true, updatedAt: true },
        orderBy: { updatedAt: 'desc' },
      });
      console.log('\n=== AGENTS (after fix) ===');
      console.log(JSON.stringify(agents, null, 2));
    }
  }

  await prisma.$disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
