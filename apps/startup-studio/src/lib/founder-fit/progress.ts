import { DASHBOARD_STAGE_IDS } from '@/lib/constants';
import { getDbConfig } from '@/lib/db/config';
import { getPrisma } from '@/lib/db/client';

type ProgressRow = {
  stageId: string;
  status: string;
  currentStep: string | null;
  currentScreen: string | null;
};

const memoryProgress = new Map<string, ProgressRow[]>();

/** Short TTL cache — unlock chains call getFounderStageProgress many times per request. */
const progressReadCache = new Map<string, { at: number; rows: ProgressRow[] }>();
const PROGRESS_CACHE_TTL_MS = 3_000;

function memoryKey(tenantId: string, userId: string) {
  return `${tenantId}::${userId}`;
}

function readCachedProgress(tenantId: string, userId: string): ProgressRow[] | null {
  const hit = progressReadCache.get(memoryKey(tenantId, userId));
  if (!hit) return null;
  if (Date.now() - hit.at > PROGRESS_CACHE_TTL_MS) {
    progressReadCache.delete(memoryKey(tenantId, userId));
    return null;
  }
  return hit.rows;
}

function writeCachedProgress(tenantId: string, userId: string, rows: ProgressRow[]) {
  progressReadCache.set(memoryKey(tenantId, userId), { at: Date.now(), rows });
}

function invalidateProgressCache(tenantId: string, userId: string) {
  progressReadCache.delete(memoryKey(tenantId, userId));
}

function defaultRows(): ProgressRow[] {
  return DASHBOARD_STAGE_IDS.map((stageId) => ({
    stageId,
    status: stageId === 'founder_fit' ? 'active' : 'locked',
    currentStep: stageId === 'founder_fit' ? 'profile' : null,
    currentScreen: stageId === 'founder_fit' ? 'explainer' : null,
  }));
}

/** Ensures all dashboard stage progress rows exist; founder_fit starts active. */
export async function ensureFounderStageProgress(tenantId: string, userId: string): Promise<ProgressRow[]> {
  const cached = readCachedProgress(tenantId, userId);
  if (cached) return cached;

  if (getDbConfig().mode !== 'prisma') {
    const key = memoryKey(tenantId, userId);
    const existing = memoryProgress.get(key) || [];
    const existingIds = new Set(existing.map((row) => row.stageId));
    const missing = defaultRows().filter((row) => !existingIds.has(row.stageId));
    if (!existing.length) {
      const rows = defaultRows();
      memoryProgress.set(key, rows);
      writeCachedProgress(tenantId, userId, rows);
      return rows;
    }
    if (missing.length) {
      const rows = [...existing, ...missing];
      memoryProgress.set(key, rows);
      writeCachedProgress(tenantId, userId, rows);
      return rows;
    }
    writeCachedProgress(tenantId, userId, existing);
    return existing;
  }

  const prisma = getPrisma();
  const existing = await prisma.founderStageProgress.findMany({
    where: { tenantId, userId },
  });
  const existingIds = new Set(existing.map((row) => row.stageId));
  const missing = DASHBOARD_STAGE_IDS.filter((stageId) => !existingIds.has(stageId));

  // Only insert missing stages (e.g. new mvp_launch). Full upsert-per-stage was
  // O(stages × unlock-chain calls) against remote Postgres and stalled /mvp ~80s.
  if (missing.length) {
    try {
      await prisma.founderStageProgress.createMany({
        data: missing.map((stageId) => ({
          tenantId,
          userId,
          stageId,
          status: stageId === 'founder_fit' ? 'active' : 'locked',
          currentStep: stageId === 'founder_fit' ? 'profile' : null,
          currentScreen: stageId === 'founder_fit' ? 'explainer' : null,
        })),
        skipDuplicates: true,
      });
    } catch {
      // Fallback: create missing rows one-by-one; ignore concurrent unique races.
      for (const stageId of missing) {
        try {
          await prisma.founderStageProgress.create({
            data: {
              tenantId,
              userId,
              stageId,
              status: stageId === 'founder_fit' ? 'active' : 'locked',
              currentStep: stageId === 'founder_fit' ? 'profile' : null,
              currentScreen: stageId === 'founder_fit' ? 'explainer' : null,
            },
          });
        } catch (inner) {
          if (!isPrismaUniqueViolation(inner)) throw inner;
        }
      }
    }
  }

  const rows =
    missing.length === 0
      ? existing
      : await prisma.founderStageProgress.findMany({ where: { tenantId, userId } });
  const mapped = rows.map((row) => ({
    stageId: row.stageId,
    status: row.status,
    currentStep: row.currentStep,
    currentScreen: row.currentScreen,
  }));
  writeCachedProgress(tenantId, userId, mapped);
  return mapped;
}

function isPrismaUniqueViolation(error: unknown): boolean {
  return Boolean(
    error &&
      typeof error === 'object' &&
      'code' in error &&
      (error as { code?: string }).code === 'P2002',
  );
}

export async function getFounderStageProgress(tenantId: string, userId: string): Promise<ProgressRow[]> {
  return ensureFounderStageProgress(tenantId, userId);
}

export async function updateFounderFitCursor(input: {
  tenantId: string;
  userId: string;
  currentStep: string;
  currentScreen: string;
}): Promise<void> {
  await updateStageCursor({ ...input, stageId: 'founder_fit' });
}

export async function updateIdeationCursor(input: {
  tenantId: string;
  userId: string;
  currentStep: string;
  currentScreen: string;
}): Promise<void> {
  await updateStageCursor({ ...input, stageId: 'ideation' });
}

export async function updateMarketResearchCursor(input: {
  tenantId: string;
  userId: string;
  currentStep: string;
  currentScreen: string;
}): Promise<void> {
  await updateStageCursor({ ...input, stageId: 'market_research' });
}

export async function updateValidationCursor(input: {
  tenantId: string;
  userId: string;
  currentStep: string;
  currentScreen: string;
}): Promise<void> {
  await updateStageCursor({ ...input, stageId: 'validation' });
}

export async function updateHypothesisCursor(input: {
  tenantId: string;
  userId: string;
  currentStep: string;
  currentScreen: string;
}): Promise<void> {
  await updateStageCursor({ ...input, stageId: 'hypothesis' });
}

export async function updatePretotypingCursor(input: {
  tenantId: string;
  userId: string;
  currentStep: string;
  currentScreen: string;
}): Promise<void> {
  await updateStageCursor({ ...input, stageId: 'pretotyping' });
}

export async function updateMvpCursor(input: {
  tenantId: string;
  userId: string;
  currentStep: string;
  currentScreen: string;
}): Promise<void> {
  await updateStageCursor({ ...input, stageId: 'mvp' });
}

export async function updateMvpLaunchCursor(input: {
  tenantId: string;
  userId: string;
  currentStep: string;
  currentScreen: string;
}): Promise<void> {
  await updateStageCursor({ ...input, stageId: 'mvp_launch' });
}

async function updateStageCursor(input: {
  tenantId: string;
  userId: string;
  stageId: string;
  currentStep: string;
  currentScreen: string;
}): Promise<void> {
  await ensureFounderStageProgress(input.tenantId, input.userId);
  invalidateProgressCache(input.tenantId, input.userId);

  if (getDbConfig().mode !== 'prisma') {
    const rows = memoryProgress.get(memoryKey(input.tenantId, input.userId)) || [];
    const next = rows.map((row) =>
      row.stageId === input.stageId
        ? { ...row, currentStep: input.currentStep, currentScreen: input.currentScreen }
        : row,
    );
    memoryProgress.set(memoryKey(input.tenantId, input.userId), next);
    writeCachedProgress(input.tenantId, input.userId, next);
    return;
  }

  await getPrisma().founderStageProgress.update({
    where: {
      tenantId_userId_stageId: {
        tenantId: input.tenantId,
        userId: input.userId,
        stageId: input.stageId,
      },
    },
    data: {
      currentStep: input.currentStep,
      currentScreen: input.currentScreen,
    },
  });

  const cached = readCachedProgress(input.tenantId, input.userId);
  if (cached) {
    writeCachedProgress(
      input.tenantId,
      input.userId,
      cached.map((row) =>
        row.stageId === input.stageId
          ? { ...row, currentStep: input.currentStep, currentScreen: input.currentScreen }
          : row,
      ),
    );
  }
}

export async function setStageProgressStatus(input: {
  tenantId: string;
  userId: string;
  stageId: string;
  status: 'locked' | 'active' | 'complete';
  currentStep?: string | null;
  currentScreen?: string | null;
}): Promise<void> {
  const prior = await ensureFounderStageProgress(input.tenantId, input.userId);
  invalidateProgressCache(input.tenantId, input.userId);

  if (getDbConfig().mode !== 'prisma') {
    const key = memoryKey(input.tenantId, input.userId);
    const rows = memoryProgress.get(key) || [];
    const next = rows.map((row) =>
      row.stageId === input.stageId
        ? {
            ...row,
            status: input.status,
            currentStep:
              input.currentStep !== undefined ? input.currentStep : row.currentStep,
            currentScreen:
              input.currentScreen !== undefined ? input.currentScreen : row.currentScreen,
          }
        : row,
    );
    memoryProgress.set(key, next);
    writeCachedProgress(input.tenantId, input.userId, next);
    return;
  }

  await getPrisma().founderStageProgress.update({
    where: {
      tenantId_userId_stageId: {
        tenantId: input.tenantId,
        userId: input.userId,
        stageId: input.stageId,
      },
    },
    data: {
      status: input.status,
      ...(input.currentStep !== undefined ? { currentStep: input.currentStep } : {}),
      ...(input.currentScreen !== undefined ? { currentScreen: input.currentScreen } : {}),
    },
  });

  writeCachedProgress(
    input.tenantId,
    input.userId,
    prior.map((row) =>
      row.stageId === input.stageId
        ? {
            ...row,
            status: input.status,
            currentStep:
              input.currentStep !== undefined ? input.currentStep : row.currentStep,
            currentScreen:
              input.currentScreen !== undefined ? input.currentScreen : row.currentScreen,
          }
        : row,
    ),
  );
}

export function resetFounderStageProgressMemory() {
  memoryProgress.clear();
  progressReadCache.clear();
}
