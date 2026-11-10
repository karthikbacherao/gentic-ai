import { getDbConfig } from '@/lib/db/config';
import { getPrisma } from '@/lib/db/client';

export type UploadRecord = {
  id: string;
  tenantId: string;
  userId: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  storageKey: string;
  parseStatus: string;
  parseJson: unknown;
  createdAt: string;
};

const memoryUploads = new Map<string, UploadRecord>();

export async function createUploadRecord(input: {
  tenantId: string;
  userId: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  storageKey: string;
}): Promise<UploadRecord> {
  if (getDbConfig().mode !== 'prisma') {
    const row: UploadRecord = {
      id: `upl_${crypto.randomUUID()}`,
      tenantId: input.tenantId,
      userId: input.userId,
      filename: input.filename,
      mimeType: input.mimeType,
      sizeBytes: input.sizeBytes,
      storageKey: input.storageKey,
      parseStatus: 'pending',
      parseJson: null,
      createdAt: new Date().toISOString(),
    };
    memoryUploads.set(row.id, row);
    return row;
  }

  const row = await getPrisma().founderUpload.create({
    data: {
      tenantId: input.tenantId,
      userId: input.userId,
      filename: input.filename,
      mimeType: input.mimeType,
      sizeBytes: input.sizeBytes,
      storageKey: input.storageKey,
      parseStatus: 'pending',
    },
  });

  return {
    id: row.id,
    tenantId: row.tenantId,
    userId: row.userId,
    filename: row.filename,
    mimeType: row.mimeType,
    sizeBytes: row.sizeBytes,
    storageKey: row.storageKey,
    parseStatus: row.parseStatus,
    parseJson: row.parseJson,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function getUploadById(input: {
  tenantId: string;
  userId: string;
  uploadId: string;
}): Promise<UploadRecord | null> {
  if (getDbConfig().mode !== 'prisma') {
    const row = memoryUploads.get(input.uploadId);
    if (!row || row.tenantId !== input.tenantId || row.userId !== input.userId) return null;
    return row;
  }

  const row = await getPrisma().founderUpload.findFirst({
    where: {
      id: input.uploadId,
      tenantId: input.tenantId,
      userId: input.userId,
    },
  });
  if (!row) return null;
  return {
    id: row.id,
    tenantId: row.tenantId,
    userId: row.userId,
    filename: row.filename,
    mimeType: row.mimeType,
    sizeBytes: row.sizeBytes,
    storageKey: row.storageKey,
    parseStatus: row.parseStatus,
    parseJson: row.parseJson,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function updateUploadParse(input: {
  tenantId: string;
  userId: string;
  uploadId: string;
  parseStatus: string;
  parseJson: unknown;
}): Promise<UploadRecord | null> {
  if (getDbConfig().mode !== 'prisma') {
    const row = memoryUploads.get(input.uploadId);
    if (!row || row.tenantId !== input.tenantId || row.userId !== input.userId) return null;
    const next: UploadRecord = {
      ...row,
      parseStatus: input.parseStatus,
      parseJson: input.parseJson,
    };
    memoryUploads.set(input.uploadId, next);
    return next;
  }

  const existing = await getPrisma().founderUpload.findFirst({
    where: {
      id: input.uploadId,
      tenantId: input.tenantId,
      userId: input.userId,
    },
  });
  if (!existing) return null;

  const row = await getPrisma().founderUpload.update({
    where: { id: existing.id },
    data: {
      parseStatus: input.parseStatus,
      parseJson: input.parseJson as object,
    },
  });

  return {
    id: row.id,
    tenantId: row.tenantId,
    userId: row.userId,
    filename: row.filename,
    mimeType: row.mimeType,
    sizeBytes: row.sizeBytes,
    storageKey: row.storageKey,
    parseStatus: row.parseStatus,
    parseJson: row.parseJson,
    createdAt: row.createdAt.toISOString(),
  };
}

export function resetUploadMemory() {
  memoryUploads.clear();
}
