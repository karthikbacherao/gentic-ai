/**
 * Backfill knowledge wiring on existing Askable agents (configuration + source bindings).
 *
 * Usage:
 *   ASKABLE_AUDIT_ENV=production npx tsx scripts/backfill-agent-knowledge-config.ts <tenantId>
 *   ASKABLE_AUDIT_ENV=production npx tsx scripts/backfill-agent-knowledge-config.ts <tenantId> --apply --yes
 *   npx tsx scripts/backfill-agent-knowledge-config.ts <tenantId> --apply
 *
 * Options:
 *   --apply            Persist updates (default is dry-run)
 *   --yes              Required with --apply when ASKABLE_AUDIT_ENV=production
 *   --agent-id <id>    Only update a single agent
 */

import path from 'path';
import { config } from 'dotenv';
import { uncacheOptionsForModel } from '@repo/prisma-extension-redis';

const appRoot = path.join(__dirname, '..');
config({ path: path.join(appRoot, '.env') });

const envName = process.env.ASKABLE_AUDIT_ENV?.trim() || 'development';
config({ path: path.join(appRoot, `.env.${envName}`) });
process.env.PRISMA_REDIS_CACHE = 'false';
delete process.env.REDIS_URL;
delete process.env.ASKABLE_AGENT_MEM_REDIS_URL;

const args = process.argv.slice(2);
const apply = args.includes('--apply');
const yes = args.includes('--yes');
const agentIdFlagIdx = args.indexOf('--agent-id');
const agentIdFilter =
  agentIdFlagIdx >= 0 && args[agentIdFlagIdx + 1]
    ? args[agentIdFlagIdx + 1].trim()
    : null;
const tenantId = args.find((a) => !a.startsWith('--') && a !== agentIdFilter)?.trim();

if (!tenantId) {
  console.error(
    'Usage: ASKABLE_AUDIT_ENV=production npx tsx scripts/backfill-agent-knowledge-config.ts <tenantId> [--apply] [--yes] [--agent-id <id>]',
  );
  process.exit(1);
}

type BindingRow = {
  id: string;
  canonicalUrl: string | null;
  status: string;
  knowledgeCollectionId: string;
};

function allowedDomainsFromBindings(bindings: BindingRow[]): string[] {
  const domains = new Set<string>();
  for (const binding of bindings) {
    if (!binding.canonicalUrl) continue;
    try {
      const host = new URL(binding.canonicalUrl).hostname.toLowerCase();
      if (!host) continue;
      domains.add(host);
      if (host.startsWith('www.')) {
        domains.add(host.slice(4));
      }
    } catch {
      // skip invalid URLs
    }
  }
  return [...domains];
}

function needsBackfill(
  configuration: Record<string, unknown>,
  expected: {
    knowledgeCollectionId: string;
    knowledgeGraphTenantId: string;
    knowledgeGraphUserId: string;
    allowedDomains: string[];
  },
): string[] {
  const missing: string[] = [];
  if (configuration.knowledgeCollectionId !== expected.knowledgeCollectionId) {
    missing.push('knowledgeCollectionId');
  }
  if (configuration.knowledgeGraphTenantId !== expected.knowledgeGraphTenantId) {
    missing.push('knowledgeGraphTenantId');
  }
  if (configuration.knowledgeGraphUserId !== expected.knowledgeGraphUserId) {
    missing.push('knowledgeGraphUserId');
  }
  const currentDomains = Array.isArray(configuration.allowedDomains)
    ? [...configuration.allowedDomains].sort().join(',')
    : '';
  const expectedDomains = [...expected.allowedDomains].sort().join(',');
  if (currentDomains !== expectedDomains) {
    missing.push('allowedDomains');
  }
  return missing;
}

async function main() {
  const { default: prisma } = await import('@repo/database');

  const bindings = await prisma.askbSourceBinding.findMany({
    where: { tenantId, status: 'active' },
    select: {
      id: true,
      canonicalUrl: true,
      status: true,
      knowledgeCollectionId: true,
    },
    orderBy: { updatedAt: 'desc' },
  });

  const collections = await prisma.askbKnowledgeCollection.findMany({
    where: { tenantId, status: 'active' },
    select: { id: true, userId: true },
    orderBy: { updatedAt: 'desc' },
  });

  const knowledgeCollectionId =
    bindings.find((b) => b.knowledgeCollectionId)?.knowledgeCollectionId ??
    collections[0]?.id;

  if (!knowledgeCollectionId) {
    throw new Error(`No knowledge collection found for tenant ${tenantId}`);
  }

  const userId =
    collections.find((c) => c.id === knowledgeCollectionId)?.userId ??
    bindings[0] ?
      (await prisma.askbSourceBinding.findFirst({
        where: { tenantId, knowledgeCollectionId },
        select: { userId: true },
      }))?.userId
    : null;

  if (!userId) {
    throw new Error(`Could not resolve userId for tenant ${tenantId}`);
  }

  const collectionBindings = bindings.filter(
    (b) => b.knowledgeCollectionId === knowledgeCollectionId,
  );
  const allowedDomains = allowedDomainsFromBindings(collectionBindings);
  const knowledgeSourceIds = collectionBindings.map((b) => b.id);

  const expected = {
    knowledgeCollectionId,
    knowledgeGraphTenantId: tenantId,
    knowledgeGraphUserId: userId,
    allowedDomains,
  };

  console.log('=== BACKFILL PLAN ===');
  console.log({ tenantId, env: envName, apply, agentIdFilter, expected, knowledgeSourceIds });

  const agents = await prisma.askbAgent.findMany({
    where: {
      tenantId,
      ...(agentIdFilter ? { id: agentIdFilter } : {}),
    },
    select: {
      id: true,
      name: true,
      knowledgeSourceIds: true,
      configuration: true,
    },
    orderBy: { updatedAt: 'desc' },
  });

  if (agents.length === 0) {
    console.log('No agents found to update.');
    return;
  }

  const updates: Array<{
    id: string;
    name: string;
    fields: string[];
    knowledgeSourceIds: string[];
  }> = [];

  for (const agent of agents) {
    const configuration = {
      ...((agent.configuration as Record<string, unknown> | null) ?? {}),
      knowledgeCollectionId: expected.knowledgeCollectionId,
      knowledgeGraphTenantId: expected.knowledgeGraphTenantId,
      knowledgeGraphUserId: expected.knowledgeGraphUserId,
      allowedDomains: expected.allowedDomains,
    };

    const fields = needsBackfill(
      (agent.configuration as Record<string, unknown> | null) ?? {},
      expected,
    );
    const sourceIdsChanged =
      JSON.stringify([...agent.knowledgeSourceIds].sort()) !==
      JSON.stringify([...knowledgeSourceIds].sort());

    if (fields.length === 0 && !sourceIdsChanged) {
      console.log(`\n[skip] ${agent.id} (${agent.name}) — already wired`);
      continue;
    }

    updates.push({
      id: agent.id,
      name: agent.name,
      fields: sourceIdsChanged ? [...fields, 'knowledgeSourceIds'] : fields,
      knowledgeSourceIds,
    });

    console.log(`\n[update] ${agent.id} (${agent.name})`);
    console.log('  fields:', fields.length ? fields : ['knowledgeSourceIds only']);
    console.log('  configuration:', JSON.stringify(configuration, null, 2));

    if (apply) {
      if (envName === 'production' && !yes) {
        console.error('\nBlocked: production requires --yes with --apply');
        process.exit(2);
      }

      await prisma.askbAgent.update({
        where: { id: agent.id },
        data: {
          configuration,
          knowledgeSourceIds,
          updatedAt: new Date(),
        },
        ...uncacheOptionsForModel(prisma, { model: 'AskbAgent', id: agent.id }),
      });
      console.log('  applied.');
    }
  }

  if (updates.length === 0) {
    console.log('\n=== RESULT === nothing to change');
    return;
  }

  console.log(
    `\n=== RESULT === ${updates.length} agent(s) ${apply ? 'updated' : 'would be updated'}:`,
    updates.map((u) => `${u.id} (${u.fields.join(', ')})`).join('; '),
  );

  if (!apply) {
    console.log('Re-run with --apply' + (envName === 'production' ? ' --yes' : '') + ' to persist.');
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    const { default: prisma } = await import('@repo/database');
    await prisma.$disconnect();
  });
