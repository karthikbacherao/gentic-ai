import { getDbConfig } from '@/lib/db/config';
import { getPrisma } from '@/lib/db/client';
import type { FactStatus, WorkspaceFact } from './types';

const memoryFacts = new Map<string, Map<string, WorkspaceFact>>();

function storeKey(tenantId: string, userId: string) {
  return `${tenantId}::${userId}`;
}

function getMemoryStore(tenantId: string, userId: string) {
  const key = storeKey(tenantId, userId);
  let store = memoryFacts.get(key);
  if (!store) {
    store = new Map();
    memoryFacts.set(key, store);
  }
  return store;
}

export async function upsertFact(input: {
  tenantId: string;
  userId: string;
  factKey: string;
  namespace: string;
  value: unknown;
  status?: FactStatus;
  sourceArtifactKey?: string | null;
  sourceVersion?: number | null;
}): Promise<WorkspaceFact> {
  const status = input.status ?? 'draft';
  const fact: WorkspaceFact = {
    factKey: input.factKey,
    namespace: input.namespace,
    value: input.value,
    status,
    sourceArtifactKey: input.sourceArtifactKey ?? null,
    sourceVersion: input.sourceVersion ?? null,
  };

  if (getDbConfig().mode !== 'prisma') {
    getMemoryStore(input.tenantId, input.userId).set(input.factKey, fact);
    return fact;
  }

  const prisma = getPrisma();
  await prisma.founderWorkspaceFact.upsert({
    where: {
      tenantId_userId_factKey: {
        tenantId: input.tenantId,
        userId: input.userId,
        factKey: input.factKey,
      },
    },
    create: {
      tenantId: input.tenantId,
      userId: input.userId,
      factKey: input.factKey,
      namespace: input.namespace,
      value: input.value as object,
      status,
      sourceArtifactKey: input.sourceArtifactKey ?? null,
      sourceVersion: input.sourceVersion ?? null,
    },
    update: {
      namespace: input.namespace,
      value: input.value as object,
      status,
      sourceArtifactKey: input.sourceArtifactKey ?? null,
      sourceVersion: input.sourceVersion ?? null,
    },
  });
  return fact;
}

export async function getFacts(input: {
  tenantId: string;
  userId: string;
  namespaces?: string[];
  factKeys?: string[];
  status?: FactStatus;
}): Promise<WorkspaceFact[]> {
  if (getDbConfig().mode !== 'prisma') {
    let facts = Array.from(getMemoryStore(input.tenantId, input.userId).values());
    if (input.namespaces?.length) {
      const set = new Set(input.namespaces);
      facts = facts.filter((f) => set.has(f.namespace));
    }
    if (input.factKeys?.length) {
      const set = new Set(input.factKeys);
      facts = facts.filter((f) => set.has(f.factKey));
    }
    if (input.status) {
      facts = facts.filter((f) => f.status === input.status);
    }
    return facts;
  }

  const prisma = getPrisma();
  const rows = await prisma.founderWorkspaceFact.findMany({
    where: {
      tenantId: input.tenantId,
      userId: input.userId,
      ...(input.namespaces?.length ? { namespace: { in: input.namespaces } } : {}),
      ...(input.factKeys?.length ? { factKey: { in: input.factKeys } } : {}),
      ...(input.status ? { status: input.status } : {}),
    },
  });

  return rows.map((row) => ({
    factKey: row.factKey,
    namespace: row.namespace,
    value: row.value,
    status: row.status as FactStatus,
    sourceArtifactKey: row.sourceArtifactKey,
    sourceVersion: row.sourceVersion,
  }));
}

export async function getFact(
  tenantId: string,
  userId: string,
  factKey: string,
): Promise<WorkspaceFact | null> {
  const facts = await getFacts({ tenantId, userId, factKeys: [factKey] });
  return facts[0] ?? null;
}

export function resetWorkspaceFactMemory() {
  memoryFacts.clear();
}
