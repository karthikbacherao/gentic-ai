import { beforeEach, describe, expect, it, vi } from 'vitest';

const getLatestArtifact = vi.fn();
const getFounderStageProgress = vi.fn();
const setStageProgressStatus = vi.fn();
const syncValidationUnlock = vi.fn();

vi.mock('@/lib/founder-fit/artifacts/store', () => ({
  getLatestArtifact: (...args: unknown[]) => getLatestArtifact(...args),
}));

vi.mock('@/lib/founder-fit/progress', () => ({
  getFounderStageProgress: (...args: unknown[]) => getFounderStageProgress(...args),
  setStageProgressStatus: (...args: unknown[]) => setStageProgressStatus(...args),
}));

vi.mock('@/lib/problem-validation/sync-unlock', () => ({
  syncValidationUnlock: (...args: unknown[]) => syncValidationUnlock(...args),
}));

import { syncHypothesisUnlock } from '@/lib/hypothesis/sync-unlock';

describe('syncHypothesisUnlock', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('activates pretotyping when Phase 5 master is locked', async () => {
    const afterValidation = [
      { stageId: 'hypothesis', status: 'active', currentStep: 'rat', currentScreen: 'form' },
      { stageId: 'pretotyping', status: 'locked', currentStep: null, currentScreen: null },
    ];
    const afterPhase5 = [
      {
        stageId: 'hypothesis',
        status: 'complete',
        currentStep: 'rat',
        currentScreen: 'report',
      },
      {
        stageId: 'pretotyping',
        status: 'active',
        currentStep: null,
        currentScreen: 'explainer',
      },
    ];

    syncValidationUnlock.mockResolvedValue(afterValidation);
    getFounderStageProgress.mockResolvedValue(afterPhase5);
    getLatestArtifact.mockResolvedValue({ status: 'locked' });
    setStageProgressStatus.mockResolvedValue(undefined);

    const next = await syncHypothesisUnlock({ tenantId: 't1', userId: 'u1' });
    expect(setStageProgressStatus).toHaveBeenCalledWith(
      expect.objectContaining({ stageId: 'hypothesis', status: 'complete' }),
    );
    expect(setStageProgressStatus).toHaveBeenCalledWith(
      expect.objectContaining({ stageId: 'pretotyping', status: 'active' }),
    );
    expect(next.find((r) => r.stageId === 'pretotyping')?.status).toBe('active');
  });

  it('re-locks pretotyping if Phase 5 is not locked and hypothesis incomplete', async () => {
    const progress = [
      { stageId: 'hypothesis', status: 'active', currentStep: 'formulation', currentScreen: 'form' },
      { stageId: 'pretotyping', status: 'active', currentStep: null, currentScreen: null },
    ];
    const fixed = [
      { stageId: 'hypothesis', status: 'active', currentStep: 'formulation', currentScreen: 'form' },
      { stageId: 'pretotyping', status: 'locked', currentStep: null, currentScreen: null },
    ];

    syncValidationUnlock.mockResolvedValue(progress);
    getFounderStageProgress.mockResolvedValue(fixed);
    getLatestArtifact.mockResolvedValue(null);
    setStageProgressStatus.mockResolvedValue(undefined);

    await syncHypothesisUnlock({ tenantId: 't1', userId: 'u1' });
    expect(setStageProgressStatus).toHaveBeenCalledWith(
      expect.objectContaining({ stageId: 'pretotyping', status: 'locked' }),
    );
  });
});
