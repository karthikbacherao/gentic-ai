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
  return {
    id: row.id,
    tenantId: row.tenantId,
    userId: row.userId,
    status: row.status as ResearchJobStatus,
    providerId: row.providerId,
    externalId: row.externalId,
    parentExternalId: row.parentExternalId,
    lastEventId: row.lastEventId,
    taskSnapshot: row.taskSnapshot,
    researchBrief: row.researchBrief,
    planText: row.planText,
    reportText: row.reportText,
    reportCitations: row.reportCitations,
    providerMeta: row.providerMeta,
    extractedIdeaIds: Array.isArray(row.extractedIdeaIds)
      ? (row.extractedIdeaIds as string[])
      : [],
    error: row.error,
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
        taskSnapshot: input.taskSnapshot as object,
        researchBrief: input.researchBrief,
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

  try {
    const row = await getPrisma().ideationResearchJob.update({
      where: { id: input.jobId },
      data: {
        status: next.status,
        externalId: next.externalId ?? null,
        parentExternalId: next.parentExternalId ?? null,
        lastEventId: next.lastEventId ?? null,
        planText: next.planText ?? null,
        reportText: next.reportText ?? null,
        reportCitations: (next.reportCitations as object) ?? undefined,
        providerMeta: (next.providerMeta as object) ?? undefined,
        extractedIdeaIds: next.extractedIdeaIds,
        error: next.error ?? null,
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
