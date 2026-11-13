import {
  decodeNullableString,
  decodeStoredJson,
  decodeStoredString,
  encodeJsonForStorage,
  encodeNullableStringForStorage,
  encodeStringForStorage,
} from '@/lib/crypto';
import { researchJobFieldCtx } from '@/lib/crypto/field-contexts';
import { getDbConfig } from '@/lib/db/config';
import { getPrisma } from '@/lib/db/client';
import type {
  IdeationResearchJobRecord,
  ResearchJobStatus,
} from '@/lib/ideation/research/types';

const memoryJobs = new Map<string, IdeationResearchJobRecord>();

function memoryKey(tenantId: string, userId: string, id: string) {
  return `${tenantId}::${userId}::${id}`;
}

function jobCtx(
  tenantId: string,
  userId: string,
  jobId: string,
  column: string,
) {
  return researchJobFieldCtx({ tenantId, userId, jobId, column });
}

function decodeJobFields(row: {
  id: string;
  tenantId: string;
  userId: string;
  taskSnapshot: unknown;
  researchBrief: string;
  planText: string | null;
  reportText: string | null;
  reportCitations: unknown;
  providerMeta: unknown;
  error: string | null;
}): Pick<
  IdeationResearchJobRecord,
  | 'taskSnapshot'
  | 'researchBrief'
  | 'planText'
  | 'reportText'
  | 'reportCitations'
  | 'providerMeta'
  | 'error'
> {
  const c = (column: string) => jobCtx(row.tenantId, row.userId, row.id, column);
  return {
    taskSnapshot: decodeStoredJson(row.taskSnapshot, c('taskSnapshot')),
    researchBrief: decodeStoredString(row.researchBrief, c('researchBrief')),
    planText: decodeNullableString(row.planText, c('planText')),
    reportText: decodeNullableString(row.reportText, c('reportText')),
    reportCitations:
      row.reportCitations == null
        ? null
        : decodeStoredJson(row.reportCitations, c('reportCitations')),
    providerMeta:
      row.providerMeta == null
        ? null
        : decodeStoredJson(row.providerMeta, c('providerMeta')),
    error: decodeNullableString(row.error, c('error')),
  };
}

function encodeJobPatch(
  tenantId: string,
  userId: string,
  jobId: string,
  patch: Partial<{
    taskSnapshot: unknown;
    researchBrief: string;
    planText: string | null;
    reportText: string | null;
    reportCitations: unknown;
    providerMeta: unknown;
    error: string | null;
  }>,
) {
  const c = (column: string) => jobCtx(tenantId, userId, jobId, column);
  return {
    ...(patch.taskSnapshot !== undefined
      ? { taskSnapshot: encodeJsonForStorage(patch.taskSnapshot, c('taskSnapshot')) }
      : {}),
    ...(patch.researchBrief !== undefined
      ? {
          researchBrief: encodeStringForStorage(patch.researchBrief, c('researchBrief')),
        }
      : {}),
    ...(patch.planText !== undefined
      ? { planText: encodeNullableStringForStorage(patch.planText, c('planText')) }
      : {}),
    ...(patch.reportText !== undefined
      ? {
          reportText: encodeNullableStringForStorage(patch.reportText, c('reportText')),
        }
      : {}),
    ...(patch.reportCitations !== undefined
      ? {
          reportCitations:
            patch.reportCitations == null
              ? null
              : encodeJsonForStorage(patch.reportCitations, c('reportCitations')),
        }
      : {}),
    ...(patch.providerMeta !== undefined
      ? {
          providerMeta:
            patch.providerMeta == null
              ? null
              : encodeJsonForStorage(patch.providerMeta, c('providerMeta')),
        }
      : {}),
    ...(patch.error !== undefined
      ? { error: encodeNullableStringForStorage(patch.error, c('error')) }
      : {}),
  };
}

function fromPrisma(row: {
  id: string;
  tenantId: string;
  userId: string;
  status: string;
  providerId: string;
  externalId: string | null;
  parentExternalId: string | null;
  lastEventId: string | null;
  taskSnapshot: unknown;
  researchBrief: string;
  planText: string | null;
  reportText: string | null;
  reportCitations: unknown;
  providerMeta: unknown;
  extractedIdeaIds: unknown;
  error: string | null;
  createdAt: Date;
  updatedAt: Date;
}): IdeationResearchJobRecord {
  const decoded = decodeJobFields(row);
  return {
    id: row.id,
    tenantId: row.tenantId,
    userId: row.userId,
    status: row.status as ResearchJobStatus,
    providerId: row.providerId,
    externalId: row.externalId,
    parentExternalId: row.parentExternalId,
    lastEventId: row.lastEventId,
    ...decoded,
    extractedIdeaIds: Array.isArray(row.extractedIdeaIds)
      ? (row.extractedIdeaIds as string[])
      : [],
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function createResearchJob(input: {
  tenantId: string;
  userId: string;
  providerId: string;
  taskSnapshot: unknown;
  researchBrief: string;
  status?: ResearchJobStatus;
}): Promise<IdeationResearchJobRecord> {
  const now = new Date();
  const id = `job_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  const encoded = encodeJobPatch(input.tenantId, input.userId, id, {
    taskSnapshot: input.taskSnapshot,
    researchBrief: input.researchBrief,
  });
  const base: IdeationResearchJobRecord = {
    id,
    tenantId: input.tenantId,
    userId: input.userId,
    status: input.status || 'queued',
    providerId: input.providerId,
    taskSnapshot: input.taskSnapshot,
    researchBrief: input.researchBrief,
    extractedIdeaIds: [],
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };

  if (getDbConfig().mode !== 'prisma') {
    memoryJobs.set(memoryKey(input.tenantId, input.userId, id), base);
    return base;
  }

  try {
    const row = await getPrisma().ideationResearchJob.create({
      data: {
        id,
        tenantId: input.tenantId,
        userId: input.userId,
        status: base.status,
        providerId: input.providerId,
        taskSnapshot: encoded.taskSnapshot as object,
        researchBrief: encoded.researchBrief as string,
        extractedIdeaIds: [],
      },
    });
    return fromPrisma(row);
  } catch {
    // Table may not exist yet in some local envs — fall back to memory.
    memoryJobs.set(memoryKey(input.tenantId, input.userId, id), base);
    return base;
  }
}

export async function getResearchJob(input: {
  tenantId: string;
  userId: string;
  jobId: string;
}): Promise<IdeationResearchJobRecord | null> {
  const mem = memoryJobs.get(memoryKey(input.tenantId, input.userId, input.jobId));
  if (mem) return mem;

  if (getDbConfig().mode !== 'prisma') return null;

  try {
    const row = await getPrisma().ideationResearchJob.findFirst({
      where: {
        id: input.jobId,
        tenantId: input.tenantId,
        userId: input.userId,
      },
    });
    return row ? fromPrisma(row) : null;
  } catch {
    return null;
  }
}

export async function updateResearchJob(input: {
  tenantId: string;
  userId: string;
  jobId: string;
  patch: Partial<
    Pick<
      IdeationResearchJobRecord,
      | 'status'
      | 'externalId'
      | 'parentExternalId'
      | 'lastEventId'
      | 'planText'
      | 'reportText'
      | 'reportCitations'
      | 'providerMeta'
      | 'extractedIdeaIds'
      | 'error'
    >
  >;
}): Promise<IdeationResearchJobRecord | null> {
  const existing = await getResearchJob(input);
  if (!existing) return null;

  const next: IdeationResearchJobRecord = {
    ...existing,
    ...input.patch,
    updatedAt: new Date().toISOString(),
  };

  const memKey = memoryKey(input.tenantId, input.userId, input.jobId);
  if (memoryJobs.has(memKey) || getDbConfig().mode !== 'prisma') {
    memoryJobs.set(memKey, next);
    if (getDbConfig().mode !== 'prisma') return next;
  }

  const encoded = encodeJobPatch(input.tenantId, input.userId, input.jobId, {
    planText: input.patch.planText,
    reportText: input.patch.reportText,
    reportCitations: input.patch.reportCitations,
    providerMeta: input.patch.providerMeta,
    error: input.patch.error,
  });

  try {
    const row = await getPrisma().ideationResearchJob.update({
      where: { id: input.jobId },
      data: {
        status: next.status,
        externalId: next.externalId ?? null,
        parentExternalId: next.parentExternalId ?? null,
        lastEventId: next.lastEventId ?? null,
        planText:
          input.patch.planText !== undefined
            ? (encoded.planText as string | null)
            : undefined,
        reportText:
          input.patch.reportText !== undefined
            ? (encoded.reportText as string | null)
            : undefined,
        reportCitations:
          input.patch.reportCitations !== undefined
            ? ((encoded.reportCitations as object | null) ?? undefined)
            : undefined,
        providerMeta:
          input.patch.providerMeta !== undefined
            ? ((encoded.providerMeta as object | null) ?? undefined)
            : undefined,
        extractedIdeaIds: next.extractedIdeaIds,
        error:
          input.patch.error !== undefined ? (encoded.error as string | null) : undefined,
      },
    });
    return fromPrisma(row);
  } catch {
    memoryJobs.set(memKey, next);
    return next;
  }
}

export function resetResearchJobMemory() {
  memoryJobs.clear();
}
