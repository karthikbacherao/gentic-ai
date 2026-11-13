import {
  decodeStoredJson,
  decodeStoredString,
  encodeJsonForStorage,
  encodeStringForStorage,
} from '@/lib/crypto';
import { uploadFieldCtx } from '@/lib/crypto/field-contexts';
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

function filenameCtx(row: {
  tenantId: string;
  userId: string;
  storageKey: string;
  id?: string;
}) {
  return uploadFieldCtx({
    tenantId: row.tenantId,
    userId: row.userId,
    column: 'filename',
    storageKey: row.storageKey,
    rowId: row.id,
  });
}

function parseCtx(row: {
  tenantId: string;
  userId: string;
  storageKey: string;
  id?: string;
}) {
  return uploadFieldCtx({
    tenantId: row.tenantId,
    userId: row.userId,
    column: 'parseJson',
    storageKey: row.storageKey,
    rowId: row.id,
  });
}

function mapUpload(row: {
  id: string;
  tenantId: string;
  userId: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  storageKey: string;
  parseStatus: string;
  parseJson: unknown;
  createdAt: Date | string;
}): UploadRecord {
  return {
    id: row.id,
    tenantId: row.tenantId,
    userId: row.userId,
    filename: decodeStoredString(row.filename, filenameCtx(row)),
    mimeType: row.mimeType,
    sizeBytes: row.sizeBytes,
    storageKey: row.storageKey,
    parseStatus: row.parseStatus,
    parseJson:
      row.parseJson == null ? null : decodeStoredJson(row.parseJson, parseCtx(row)),
    createdAt:
      typeof row.createdAt === 'string' ? row.createdAt : row.createdAt.toISOString(),
  };
}

export async function createUploadRecord(input: {
  tenantId: string;
  userId: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  storageKey: string;
}): Promise<UploadRecord> {
  const id = `upl_${crypto.randomUUID()}`;
  const filenameStored = encodeStringForStorage(
    input.filename,
    filenameCtx({ ...input, id }),
  );

  if (getDbConfig().mode !== 'prisma') {
    const row: UploadRecord = {
      id,
      tenantId: input.tenantId,
      userId: input.userId,
      filename: filenameStored,
      mimeType: input.mimeType,
      sizeBytes: input.sizeBytes,
      storageKey: input.storageKey,
      parseStatus: 'pending',
      parseJson: null,
      createdAt: new Date().toISOString(),
    };
    memoryUploads.set(row.id, row);
    return mapUpload(row);
  }

  const row = await getPrisma().founderUpload.create({
    data: {
      id,
      tenantId: input.tenantId,
      userId: input.userId,
      filename: filenameStored,
      mimeType: input.mimeType,
      sizeBytes: input.sizeBytes,
      storageKey: input.storageKey,
      parseStatus: 'pending',
    },
  });

  return mapUpload(row);
}

export async function getUploadById(input: {
  tenantId: string;
  userId: string;
  uploadId: string;
}): Promise<UploadRecord | null> {
  if (getDbConfig().mode !== 'prisma') {
    const row = memoryUploads.get(input.uploadId);
    if (!row || row.tenantId !== input.tenantId || row.userId !== input.userId) return null;
    return mapUpload(row);
  }

  const row = await getPrisma().founderUpload.findFirst({
    where: {
      id: input.uploadId,
      tenantId: input.tenantId,
      userId: input.userId,
    },
  });
  if (!row) return null;
  return mapUpload(row);
}

export async function updateUploadParse(input: {
  tenantId: string;
  userId: string;
  uploadId: string;
  parseStatus: string;
  parseJson: unknown;
}): Promise<UploadRecord | null> {
  const existing = await getUploadById(input);
  if (!existing) return null;

  const parseStored = encodeJsonForStorage(
    input.parseJson,
    parseCtx({
      tenantId: input.tenantId,
      userId: input.userId,
      storageKey: existing.storageKey,
      id: existing.id,
    }),
  );

  if (getDbConfig().mode !== 'prisma') {
    const row = memoryUploads.get(input.uploadId);
    if (!row) return null;
    const next: UploadRecord = {
      ...row,
      parseStatus: input.parseStatus,
      parseJson: parseStored,
    };
    memoryUploads.set(input.uploadId, next);
    return mapUpload(next);
  }

  const row = await getPrisma().founderUpload.update({
    where: { id: existing.id },
    data: {
      parseStatus: input.parseStatus,
      parseJson: parseStored as object,
    },
  });

  return mapUpload(row);
}

export function resetUploadMemory() {
  memoryUploads.clear();
}
