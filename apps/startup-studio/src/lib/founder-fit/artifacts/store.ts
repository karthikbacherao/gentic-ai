import { getDbConfig } from '@/lib/db/config';
import { getPrisma } from '@/lib/db/client';

export type ArtifactRecord = {
  id: string;
  tenantId: string;
  userId: string;
  stageId: string;
  artifactKey: string;
  version: number;
  status: 'draft' | 'locked';
  payload: unknown;
  createdAt: string;
  lockedAt: string | null;
};

const memoryArtifacts = new Map<string, ArtifactRecord[]>();

function key(tenantId: string, userId: string, artifactKey: string) {
  return `${tenantId}::${userId}::${artifactKey}`;
}

export async function getLatestArtifact(input: {
  tenantId: string;
  userId: string;
  artifactKey: string;
}): Promise<ArtifactRecord | null> {
  if (getDbConfig().mode !== 'prisma') {
    const rows = memoryArtifacts.get(key(input.tenantId, input.userId, input.artifactKey)) || [];
    return rows[rows.length - 1] ?? null;
  }

  const row = await getPrisma().founderStageArtifact.findFirst({
    where: {
      tenantId: input.tenantId,
      userId: input.userId,
      artifactKey: input.artifactKey,
    },
    orderBy: [{ version: 'desc' }, { createdAt: 'desc' }],
  });
  if (!row) return null;
  return {
    id: row.id,
    tenantId: row.tenantId,
    userId: row.userId,
    stageId: row.stageId,
    artifactKey: row.artifactKey,
    version: row.version,
    status: row.status as 'draft' | 'locked',
    payload: row.payload,
    createdAt: row.createdAt.toISOString(),
    lockedAt: row.lockedAt?.toISOString() ?? null,
  };
}

export async function upsertDraftArtifact(input: {
  tenantId: string;
  userId: string;
  stageId: string;
  artifactKey: string;
  payload: unknown;
}): Promise<ArtifactRecord> {
  const existing = await getLatestArtifact(input);
  if (existing?.status === 'locked') {
    throw new Error('Artifact is locked and cannot be drafted');
  }

  if (getDbConfig().mode !== 'prisma') {
    const k = key(input.tenantId, input.userId, input.artifactKey);
    const rows = memoryArtifacts.get(k) || [];
    const draft = rows.find((r) => r.status === 'draft');
    const next: ArtifactRecord = {
      id: draft?.id || `art_${crypto.randomUUID()}`,
      tenantId: input.tenantId,
      userId: input.userId,
      stageId: input.stageId,
      artifactKey: input.artifactKey,
      version: draft?.version ?? 1,
      status: 'draft',
      payload: input.payload,
      createdAt: draft?.createdAt || new Date().toISOString(),
      lockedAt: null,
    };
    const others = rows.filter((r) => r.id !== next.id);
    memoryArtifacts.set(k, [...others, next]);
    return next;
  }

  const prisma = getPrisma();
  if (existing?.status === 'draft') {
    const row = await prisma.founderStageArtifact.update({
      where: { id: existing.id },
      data: { payload: input.payload as object },
    });
    return {
      ...existing,
      payload: row.payload,
    };
  }

  const row = await prisma.founderStageArtifact.create({
    data: {
      tenantId: input.tenantId,
      userId: input.userId,
      stageId: input.stageId,
      artifactKey: input.artifactKey,
      version: 1,
      status: 'draft',
      payload: input.payload as object,
    },
  });

  return {
    id: row.id,
    tenantId: row.tenantId,
    userId: row.userId,
    stageId: row.stageId,
    artifactKey: row.artifactKey,
    version: row.version,
    status: 'draft',
    payload: row.payload,
    createdAt: row.createdAt.toISOString(),
    lockedAt: null,
  };
}

export async function lockArtifact(input: {
  tenantId: string;
  userId: string;
  stageId: string;
  artifactKey: string;
  payload: unknown;
}): Promise<ArtifactRecord> {
  const existing = await getLatestArtifact(input);
  if (existing?.status === 'locked') {
    return existing;
  }

  const version = existing ? existing.version + (existing.status === 'draft' ? 0 : 1) : 1;
  const lockedAt = new Date();

  if (getDbConfig().mode !== 'prisma') {
    const k = key(input.tenantId, input.userId, input.artifactKey);
    const rows = (memoryArtifacts.get(k) || []).filter((r) => r.status !== 'draft');
    const next: ArtifactRecord = {
      id: existing?.status === 'draft' ? existing.id : `art_${crypto.randomUUID()}`,
      tenantId: input.tenantId,
      userId: input.userId,
      stageId: input.stageId,
      artifactKey: input.artifactKey,
      version: existing?.status === 'draft' ? existing.version : version,
      status: 'locked',
      payload: input.payload,
      createdAt: existing?.createdAt || lockedAt.toISOString(),
      lockedAt: lockedAt.toISOString(),
    };
    memoryArtifacts.set(k, [...rows, next]);
    return next;
  }

  const prisma = getPrisma();
  if (existing?.status === 'draft') {
    const row = await prisma.founderStageArtifact.update({
      where: { id: existing.id },
      data: {
        status: 'locked',
        payload: input.payload as object,
        lockedAt,
      },
    });
    return {
      id: row.id,
      tenantId: row.tenantId,
      userId: row.userId,
      stageId: row.stageId,
      artifactKey: row.artifactKey,
      version: row.version,
      status: 'locked',
      payload: row.payload,
      createdAt: row.createdAt.toISOString(),
      lockedAt: row.lockedAt?.toISOString() ?? null,
    };
  }

  const row = await prisma.founderStageArtifact.create({
    data: {
      tenantId: input.tenantId,
      userId: input.userId,
      stageId: input.stageId,
      artifactKey: input.artifactKey,
      version,
      status: 'locked',
      payload: input.payload as object,
      lockedAt,
    },
  });

  return {
    id: row.id,
    tenantId: row.tenantId,
    userId: row.userId,
    stageId: row.stageId,
    artifactKey: row.artifactKey,
    version: row.version,
    status: 'locked',
    payload: row.payload,
    createdAt: row.createdAt.toISOString(),
    lockedAt: row.lockedAt?.toISOString() ?? null,
  };
}

/**
 * Update payload on an already-locked artifact (e.g. Validation Board interview appends).
 * Refuses if missing or not locked.
 */
export async function updateLockedArtifactPayload(input: {
  tenantId: string;
  userId: string;
  artifactKey: string;
  payload: unknown;
}): Promise<ArtifactRecord> {
  const existing = await getLatestArtifact(input);
  if (!existing || existing.status !== 'locked') {
    throw new Error('Locked artifact required for payload update');
  }

  if (getDbConfig().mode !== 'prisma') {
    const k = key(input.tenantId, input.userId, input.artifactKey);
    const rows = memoryArtifacts.get(k) || [];
    const next: ArtifactRecord = {
      ...existing,
      payload: input.payload,
    };
    memoryArtifacts.set(
      k,
      rows.map((r) => (r.id === existing.id ? next : r)),
    );
    return next;
  }

  const row = await getPrisma().founderStageArtifact.update({
    where: { id: existing.id },
    data: { payload: input.payload as object },
  });

  return {
    id: row.id,
    tenantId: row.tenantId,
    userId: row.userId,
    stageId: row.stageId,
    artifactKey: row.artifactKey,
    version: row.version,
    status: 'locked',
    payload: row.payload,
    createdAt: row.createdAt.toISOString(),
    lockedAt: row.lockedAt?.toISOString() ?? null,
  };
}

/**
 * Delete all versions of the given artifact keys for a user (draft + locked).
 * Used for intentional phase resets / restarts.
 */
export async function deleteArtifactsByKeys(input: {
  tenantId: string;
  userId: string;
  artifactKeys: string[];
}): Promise<number> {
  if (!input.artifactKeys.length) return 0;

  if (getDbConfig().mode !== 'prisma') {
    let removed = 0;
    for (const artifactKey of input.artifactKeys) {
      const k = key(input.tenantId, input.userId, artifactKey);
      const rows = memoryArtifacts.get(k) || [];
      removed += rows.length;
      memoryArtifacts.delete(k);
    }
    return removed;
  }

  const result = await getPrisma().founderStageArtifact.deleteMany({
    where: {
      tenantId: input.tenantId,
      userId: input.userId,
      artifactKey: { in: input.artifactKeys },
    },
  });
  return result.count;
}

export function resetArtifactMemory() {
  memoryArtifacts.clear();
}
