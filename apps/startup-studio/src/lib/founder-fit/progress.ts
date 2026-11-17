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

function memoryKey(tenantId: string, userId: string) {
  return `${tenantId}::${userId}`;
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
  if (getDbConfig().mode !== 'prisma') {
    const key = memoryKey(tenantId, userId);
    const existing = memoryProgress.get(key);
    if (existing?.length) return existing;
    const rows = defaultRows();
    memoryProgress.set(key, rows);
    return rows;
  }

  const prisma = getPrisma();
  const existing = await prisma.founderStageProgress.findMany({
    where: { tenantId, userId },
  });
  if (existing.length >= DASHBOARD_STAGE_IDS.length) {
    return existing.map((row) => ({
      stageId: row.stageId,
      status: row.status,
      currentStep: row.currentStep,
      currentScreen: row.currentScreen,
    }));
  }

  const existingIds = new Set(existing.map((row) => row.stageId));
  for (const stageId of DASHBOARD_STAGE_IDS) {
    if (existingIds.has(stageId)) continue;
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
  }

  const rows = await prisma.founderStageProgress.findMany({ where: { tenantId, userId } });
  return rows.map((row) => ({
    stageId: row.stageId,
    status: row.status,
    currentStep: row.currentStep,
    currentScreen: row.currentScreen,
  }));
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

async function updateStageCursor(input: {
  tenantId: string;
  userId: string;
  stageId: string;
  currentStep: string;
  currentScreen: string;
}): Promise<void> {
  await ensureFounderStageProgress(input.tenantId, input.userId);

  if (getDbConfig().mode !== 'prisma') {
    const rows = memoryProgress.get(memoryKey(input.tenantId, input.userId)) || [];
    memoryProgress.set(
      memoryKey(input.tenantId, input.userId),
      rows.map((row) =>
        row.stageId === input.stageId
          ? { ...row, currentStep: input.currentStep, currentScreen: input.currentScreen }
          : row,
      ),
    );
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
}

export async function setStageProgressStatus(input: {
  tenantId: string;
  userId: string;
  stageId: string;
  status: 'locked' | 'active' | 'complete';
  currentStep?: string | null;
  currentScreen?: string | null;
}): Promise<void> {
  await ensureFounderStageProgress(input.tenantId, input.userId);

  if (getDbConfig().mode !== 'prisma') {
    const key = memoryKey(input.tenantId, input.userId);
    const rows = memoryProgress.get(key) || [];
    memoryProgress.set(
      key,
      rows.map((row) =>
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
}

export function resetFounderStageProgressMemory() {
  memoryProgress.clear();
}
