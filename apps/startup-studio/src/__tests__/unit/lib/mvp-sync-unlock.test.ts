import { beforeEach, describe, expect, it, vi } from 'vitest';

const getLatestArtifact = vi.fn();
const setStageProgressStatus = vi.fn();
const getFounderStageProgress = vi.fn();
const syncPretotypingUnlock = vi.fn();

vi.mock('@/lib/founder-fit/artifacts/store', () => ({
  getLatestArtifact: (...args: unknown[]) => getLatestArtifact(...args),
}));
vi.mock('@/lib/founder-fit/progress', () => ({
  getFounderStageProgress: (...args: unknown[]) => getFounderStageProgress(...args),
  setStageProgressStatus: (...args: unknown[]) => setStageProgressStatus(...args),
}));
vi.mock('@/lib/pretotyping/sync-unlock', () => ({
  syncPretotypingUnlock: (...args: unknown[]) => syncPretotypingUnlock(...args),
}));

import { syncMvpUnlock } from '@/lib/mvp/sync-unlock';

describe('syncMvpUnlock', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('activates mvp when Phase 6 locked and Phase 7.1 not locked', async () => {
    syncPretotypingUnlock.mockResolvedValue([
      { stageId: 'mvp', status: 'locked', currentStep: null, currentScreen: null },
    ]);
    getLatestArtifact
      .mockResolvedValueOnce({ status: 'locked' }) // phase6
      .mockResolvedValueOnce(null); // phase71
    getFounderStageProgress.mockResolvedValue([
      { stageId: 'mvp', status: 'active', currentStep: 'boundary', currentScreen: 'explainer' },
    ]);

    const next = await syncMvpUnlock({ tenantId: 't1', userId: 'u1' });
    expect(setStageProgressStatus).toHaveBeenCalledWith(
      expect.objectContaining({ stageId: 'mvp', status: 'active' }),
    );
    expect(next.find((r) => r.stageId === 'mvp')?.status).toBe('active');
  });

  it('completes mvp when Phase 7.1 locked', async () => {
    syncPretotypingUnlock.mockResolvedValue([
      { stageId: 'mvp', status: 'active', currentStep: 'prd', currentScreen: 'process' },
    ]);
    getLatestArtifact
      .mockResolvedValueOnce({ status: 'locked' })
      .mockResolvedValueOnce({ status: 'locked' });
    getFounderStageProgress.mockResolvedValue([
      { stageId: 'mvp', status: 'complete', currentStep: 'prd', currentScreen: 'report' },
    ]);

    const next = await syncMvpUnlock({ tenantId: 't1', userId: 'u1' });
    expect(setStageProgressStatus).toHaveBeenCalledWith(
      expect.objectContaining({ stageId: 'mvp', status: 'complete' }),
    );
    expect(next.find((r) => r.stageId === 'mvp')?.status).toBe('complete');
  });
});
