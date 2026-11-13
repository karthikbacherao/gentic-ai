import {
  decodeStoredJson,
  encodeJsonForStorage,
} from '@/lib/crypto';
import { artifactPayloadCtx } from '@/lib/crypto/field-contexts';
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

function payloadCtx(row: {
  tenantId: string;
  userId: string;
  artifactKey: string;
  version: number;
  id?: string;
}) {
  return artifactPayloadCtx({
    tenantId: row.tenantId,
    userId: row.userId,
    artifactKey: row.artifactKey,
    version: row.version,
    rowId: row.id,
  });
}

function decodePayload(
  stored: unknown,
  row: {
    tenantId: string;
    userId: string;
    artifactKey: string;
    version: number;
    id?: string;
  },
): unknown {
  return decodeStoredJson(stored, payloadCtx(row));
}

function encodePayload(
  payload: unknown,
  row: {
    tenantId: string;
    userId: string;
    artifactKey: string;
    version: number;
    id?: string;
  },
): unknown {
  return encodeJsonForStorage(payload, payloadCtx(row));
}

function mapRow(row: {
  id: string;
  tenantId: string;
  userId: string;
  stageId: string;
  artifactKey: string;
  version: number;
  status: string;
  payload: unknown;
  createdAt: Date | string;
  lockedAt: Date | string | null;
}): ArtifactRecord {
  const createdAt =
    typeof row.createdAt === 'string' ? row.createdAt : row.createdAt.toISOString();
  const lockedAt =
    row.lockedAt == null
      ? null
      : typeof row.lockedAt === 'string'
        ? row.lockedAt
        : row.lockedAt.toISOString();
  return {
    id: row.id,
    tenantId: row.tenantId,
    userId: row.userId,
    stageId: row.stageId,
    artifactKey: row.artifactKey,
    version: row.version,
    status: row.status as 'draft' | 'locked',
    payload: decodePayload(row.payload, row),
    createdAt,
    lockedAt,
  };
}

export async function getLatestArtifact(input: {
  tenantId: string;
  userId: string;
  artifactKey: string;
}): Promise<ArtifactRecord | null> {
  if (getDbConfig().mode !== 'prisma') {
    const rows = memoryArtifacts.get(key(input.tenantId, input.userId, input.artifactKey)) || [];
    const row = rows[rows.length - 1];
    return row ? mapRow(row) : null;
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
  return mapRow(row);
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
    const id = draft?.id || `art_${crypto.randomUUID()}`;
    const version = draft?.version ?? 1;
    const storedPayload = encodePayload(input.payload, {
      tenantId: input.tenantId,
      userId: input.userId,
      artifactKey: input.artifactKey,
      version,
      id,
    });
    const next: ArtifactRecord = {
      id,
      tenantId: input.tenantId,
      userId: input.userId,
      stageId: input.stageId,
      artifactKey: input.artifactKey,
      version,
      status: 'draft',
      payload: storedPayload,
      createdAt: draft?.createdAt || new Date().toISOString(),
      lockedAt: null,
    };
    const others = rows.filter((r) => r.id !== next.id);
    memoryArtifacts.set(k, [...others, next]);
    return mapRow(next);
  }

  const prisma = getPrisma();
  if (existing?.status === 'draft') {
    const storedPayload = encodePayload(input.payload, {
      tenantId: input.tenantId,
      userId: input.userId,
      artifactKey: input.artifactKey,
      version: existing.version,
      id: existing.id,
    });
    const row = await prisma.founderStageArtifact.update({
      where: { id: existing.id },
      data: { payload: storedPayload as object },
    });
    return mapRow(row);
  }

  const id = `art_${crypto.randomUUID()}`;
  const version = 1;
  const storedPayload = encodePayload(input.payload, {
    tenantId: input.tenantId,
    userId: input.userId,
    artifactKey: input.artifactKey,
    version,
    id,
  });
  const row = await prisma.founderStageArtifact.create({
    data: {
      id,
      tenantId: input.tenantId,
      userId: input.userId,
      stageId: input.stageId,
      artifactKey: input.artifactKey,
      version,
      status: 'draft',
      payload: storedPayload as object,
    },
  });

  return mapRow(row);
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
    const id = existing?.status === 'draft' ? existing.id : `art_${crypto.randomUUID()}`;
    const nextVersion = existing?.status === 'draft' ? existing.version : version;
    const storedPayload = encodePayload(input.payload, {
      tenantId: input.tenantId,
      userId: input.userId,
      artifactKey: input.artifactKey,
      version: nextVersion,
      id,
    });
    const next: ArtifactRecord = {
      id,
      tenantId: input.tenantId,
      userId: input.userId,
      stageId: input.stageId,
      artifactKey: input.artifactKey,
      version: nextVersion,
      status: 'locked',
      payload: storedPayload,
      createdAt: existing?.createdAt || lockedAt.toISOString(),
      lockedAt: lockedAt.toISOString(),
    };
    memoryArtifacts.set(k, [...rows, next]);
    return mapRow(next);
  }

  const prisma = getPrisma();
  if (existing?.status === 'draft') {
    const storedPayload = encodePayload(input.payload, {
      tenantId: input.tenantId,
      userId: input.userId,
      artifactKey: input.artifactKey,
      version: existing.version,
      id: existing.id,
    });
    const row = await prisma.founderStageArtifact.update({
      where: { id: existing.id },
      data: {
        status: 'locked',
        payload: storedPayload as object,
        lockedAt,
      },
    });
    return mapRow(row);
  }

  const id = `art_${crypto.randomUUID()}`;
  const storedPayload = encodePayload(input.payload, {
    tenantId: input.tenantId,
    userId: input.userId,
    artifactKey: input.artifactKey,
    version,
    id,
  });
  const row = await prisma.founderStageArtifact.create({
    data: {
      id,
      tenantId: input.tenantId,
      userId: input.userId,
      stageId: input.stageId,
      artifactKey: input.artifactKey,
      version,
      status: 'locked',
      payload: storedPayload as object,
      lockedAt,
    },
  });

  return mapRow(row);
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

  const storedPayload = encodePayload(input.payload, {
    tenantId: input.tenantId,
    userId: input.userId,
    artifactKey: input.artifactKey,
    version: existing.version,
    id: existing.id,
  });

  if (getDbConfig().mode !== 'prisma') {
    const k = key(input.tenantId, input.userId, input.artifactKey);
    const rows = memoryArtifacts.get(k) || [];
    const next: ArtifactRecord = {
      ...existing,
      payload: storedPayload,
    };
    memoryArtifacts.set(
      k,
      rows.map((r) => (r.id === existing.id ? next : r)),
    );
    return mapRow(next);
  }

  const row = await getPrisma().founderStageArtifact.update({
    where: { id: existing.id },
    data: { payload: storedPayload as object },
  });

  return mapRow(row);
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
