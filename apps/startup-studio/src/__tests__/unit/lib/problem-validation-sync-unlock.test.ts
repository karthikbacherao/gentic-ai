import { beforeEach, describe, expect, it, vi } from 'vitest';

const getLatestArtifact = vi.fn();
const getFounderStageProgress = vi.fn();
const setStageProgressStatus = vi.fn();
const syncMarketResearchUnlock = vi.fn();

vi.mock('@/lib/founder-fit/artifacts/store', () => ({
  getLatestArtifact: (...args: unknown[]) => getLatestArtifact(...args),
}));

vi.mock('@/lib/founder-fit/progress', () => ({
  getFounderStageProgress: (...args: unknown[]) => getFounderStageProgress(...args),
  setStageProgressStatus: (...args: unknown[]) => setStageProgressStatus(...args),
}));

vi.mock('@/lib/market-research/sync-unlock', () => ({
  syncMarketResearchUnlock: (...args: unknown[]) => syncMarketResearchUnlock(...args),
}));

import { syncValidationUnlock } from '@/lib/problem-validation/sync-unlock';

describe('syncValidationUnlock', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('activates hypothesis when Phase 4 is locked', async () => {
    const afterMr = [
      { stageId: 'validation', status: 'active', currentStep: 'synthesis', currentScreen: 'form' },
      { stageId: 'hypothesis', status: 'locked', currentStep: null, currentScreen: null },
    ];
    const afterPv = [
      {
        stageId: 'validation',
        status: 'complete',
        currentStep: 'synthesis',
        currentScreen: 'report',
      },
      { stageId: 'hypothesis', status: 'active', currentStep: null, currentScreen: 'explainer' },
    ];

    syncMarketResearchUnlock.mockResolvedValue(afterMr);
    getFounderStageProgress.mockResolvedValue(afterPv);
    getLatestArtifact.mockImplementation(async ({ artifactKey }: { artifactKey: string }) => {
      if (artifactKey === 'phase_3_market_sizing_artifact') return { status: 'locked' };
      if (artifactKey === 'phase_4_problem_validation_master') return { status: 'locked' };
      return null;
    });
    setStageProgressStatus.mockResolvedValue(undefined);

    const next = await syncValidationUnlock({ tenantId: 't1', userId: 'u1' });
    expect(setStageProgressStatus).toHaveBeenCalledWith(
      expect.objectContaining({ stageId: 'validation', status: 'complete' }),
    );
    expect(setStageProgressStatus).toHaveBeenCalledWith(
      expect.objectContaining({ stageId: 'hypothesis', status: 'active' }),
    );
    expect(next.find((r) => r.stageId === 'hypothesis')?.status).toBe('active');
  });

  it('keeps hypothesis locked until Phase 4', async () => {
    const progress = [
      { stageId: 'validation', status: 'active', currentStep: 'icp', currentScreen: 'explainer' },
      { stageId: 'hypothesis', status: 'active', currentStep: null, currentScreen: null },
    ];
    const fixed = [
      { stageId: 'validation', status: 'active', currentStep: 'icp', currentScreen: 'explainer' },
      { stageId: 'hypothesis', status: 'locked', currentStep: null, currentScreen: null },
    ];

    syncMarketResearchUnlock.mockResolvedValue(progress);
    getFounderStageProgress.mockResolvedValue(fixed);
    getLatestArtifact.mockImplementation(async ({ artifactKey }: { artifactKey: string }) => {
      if (artifactKey === 'phase_3_market_sizing_artifact') return { status: 'locked' };
      return null;
    });
    setStageProgressStatus.mockResolvedValue(undefined);

    await syncValidationUnlock({ tenantId: 't1', userId: 'u1' });
    expect(setStageProgressStatus).toHaveBeenCalledWith(
      expect.objectContaining({ stageId: 'hypothesis', status: 'locked' }),
    );
  });
});
