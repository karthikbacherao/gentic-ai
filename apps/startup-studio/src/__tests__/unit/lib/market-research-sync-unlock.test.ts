import { beforeEach, describe, expect, it, vi } from 'vitest';

const getLatestArtifact = vi.fn();
const getFounderStageProgress = vi.fn();
const setStageProgressStatus = vi.fn();

vi.mock('@/lib/founder-fit/artifacts/store', () => ({
  getLatestArtifact: (...args: unknown[]) => getLatestArtifact(...args),
}));

vi.mock('@/lib/founder-fit/progress', () => ({
  getFounderStageProgress: (...args: unknown[]) => getFounderStageProgress(...args),
  setStageProgressStatus: (...args: unknown[]) => setStageProgressStatus(...args),
}));

import { syncMarketResearchUnlock } from '@/lib/market-research/sync-unlock';

describe('syncMarketResearchUnlock', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('unlocks market_research and re-locks validation when Phase 2 is locked', async () => {
    const progressLocked = [
      { stageId: 'ideation', status: 'complete', currentStep: 'hypotheses', currentScreen: 'report' },
      { stageId: 'market_research', status: 'locked', currentStep: null, currentScreen: null },
      { stageId: 'validation', status: 'active', currentStep: null, currentScreen: null },
    ];
    const progressFixed = [
      { stageId: 'ideation', status: 'complete', currentStep: 'hypotheses', currentScreen: 'report' },
      {
        stageId: 'market_research',
        status: 'active',
        currentStep: 'scope',
        currentScreen: 'explainer',
      },
      { stageId: 'validation', status: 'locked', currentStep: null, currentScreen: null },
    ];

    getFounderStageProgress
      .mockResolvedValueOnce(progressLocked)
      .mockResolvedValueOnce(progressFixed);
    getLatestArtifact.mockImplementation(async ({ artifactKey }: { artifactKey: string }) => {
      if (artifactKey === 'phase_2_master_memory') {
        return { status: 'locked' };
      }
      return null;
    });

    setStageProgressStatus.mockResolvedValue(undefined);

    const next = await syncMarketResearchUnlock({ tenantId: 't1', userId: 'u1' });
    expect(setStageProgressStatus).toHaveBeenCalledWith(
      expect.objectContaining({ stageId: 'market_research', status: 'active' }),
    );
    expect(setStageProgressStatus).toHaveBeenCalledWith(
      expect.objectContaining({ stageId: 'validation', status: 'locked' }),
    );
    expect(next.find((r) => r.stageId === 'market_research')?.status).toBe('active');
  });

  it('no-ops when Phase 2 is not locked', async () => {
    const progress = [
      { stageId: 'market_research', status: 'locked', currentStep: null, currentScreen: null },
    ];
    getFounderStageProgress.mockResolvedValue(progress);
    getLatestArtifact.mockResolvedValue(null);

    const next = await syncMarketResearchUnlock({ tenantId: 't1', userId: 'u1' });
    expect(setStageProgressStatus).not.toHaveBeenCalled();
    expect(next).toEqual(progress);
  });
});
