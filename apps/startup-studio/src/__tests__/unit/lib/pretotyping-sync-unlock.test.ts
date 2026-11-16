import { beforeEach, describe, expect, it, vi } from 'vitest';

const getLatestArtifact = vi.fn();
const getFounderStageProgress = vi.fn();
const setStageProgressStatus = vi.fn();
const syncHypothesisUnlock = vi.fn();

vi.mock('@/lib/founder-fit/artifacts/store', () => ({
  getLatestArtifact: (...args: unknown[]) => getLatestArtifact(...args),
}));

vi.mock('@/lib/founder-fit/progress', () => ({
  getFounderStageProgress: (...args: unknown[]) => getFounderStageProgress(...args),
  setStageProgressStatus: (...args: unknown[]) => setStageProgressStatus(...args),
}));

vi.mock('@/lib/hypothesis/sync-unlock', () => ({
  syncHypothesisUnlock: (...args: unknown[]) => syncHypothesisUnlock(...args),
}));

import { syncPretotypingUnlock } from '@/lib/pretotyping/sync-unlock';

describe('syncPretotypingUnlock', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('completes pretotyping and activates MVP when Phase 6 master is locked', async () => {
    const afterHypothesis = [
      { stageId: 'pretotyping', status: 'active', currentStep: 'painted_door', currentScreen: 'process' },
      { stageId: 'mvp', status: 'locked', currentStep: null, currentScreen: null },
    ];
    const afterPhase6 = [
      {
        stageId: 'pretotyping',
        status: 'complete',
        currentStep: 'painted_door',
        currentScreen: 'report',
      },
      { stageId: 'mvp', status: 'active', currentStep: null, currentScreen: 'explainer' },
    ];

    syncHypothesisUnlock.mockResolvedValue(afterHypothesis);
    getFounderStageProgress.mockResolvedValue(afterPhase6);
    getLatestArtifact
      .mockResolvedValueOnce({ status: 'locked' }) // phase5
      .mockResolvedValueOnce({ status: 'locked' }); // phase6
    setStageProgressStatus.mockResolvedValue(undefined);

    const next = await syncPretotypingUnlock({ tenantId: 't1', userId: 'u1' });
    expect(setStageProgressStatus).toHaveBeenCalledWith(
      expect.objectContaining({ stageId: 'pretotyping', status: 'complete' }),
    );
    expect(setStageProgressStatus).toHaveBeenCalledWith(
      expect.objectContaining({ stageId: 'mvp', status: 'active' }),
    );
    expect(next.find((r) => r.stageId === 'mvp')?.status).toBe('active');
  });

  it('keeps MVP locked when only Phase 5 is locked', async () => {
    const progress = [
      { stageId: 'pretotyping', status: 'locked', currentStep: null, currentScreen: null },
      { stageId: 'mvp', status: 'active', currentStep: null, currentScreen: null },
    ];
    const fixed = [
      {
        stageId: 'pretotyping',
        status: 'active',
        currentStep: 'icp_refinement',
        currentScreen: 'explainer',
      },
      { stageId: 'mvp', status: 'locked', currentStep: null, currentScreen: null },
    ];

    syncHypothesisUnlock.mockResolvedValue(progress);
    getFounderStageProgress.mockResolvedValue(fixed);
    getLatestArtifact
      .mockResolvedValueOnce({ status: 'locked' }) // phase5
      .mockResolvedValueOnce(null); // phase6
    setStageProgressStatus.mockResolvedValue(undefined);

    await syncPretotypingUnlock({ tenantId: 't1', userId: 'u1' });
    expect(setStageProgressStatus).toHaveBeenCalledWith(
      expect.objectContaining({ stageId: 'mvp', status: 'locked' }),
    );
  });
});
