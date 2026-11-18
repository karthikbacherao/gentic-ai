import { getLatestArtifact } from '@/lib/founder-fit/artifacts/store';
import {
  getFounderStageProgress,
  setStageProgressStatus,
} from '@/lib/founder-fit/progress';
import { PHASE71_MASTER_ARTIFACT_KEY } from '@/lib/mvp/artifacts/keys';
import { syncMvpUnlock } from '@/lib/mvp/sync-unlock';
import { PHASE72_MASTER_ARTIFACT_KEY } from '@/lib/mvp-launch/artifacts/keys';

/**
 * Keep MVP Launch progress aligned with Phase 7.1 / 7.2 locks.
 * - Phase 7.1 locked + Phase 7.2 not → mvp_launch active
 * - Phase 7.2 master locked → mvp_launch complete
 * - Phase 7.1 missing → mvp_launch forced locked
 */
export async function syncMvpLaunchUnlock(input: {
  tenantId: string;
  userId: string;
}): Promise<Awaited<ReturnType<typeof getFounderStageProgress>>> {
  const progress = await syncMvpUnlock(input);
  const byId = Object.fromEntries(progress.map((row) => [row.stageId, row]));

  const phase71 = await getLatestArtifact({
    tenantId: input.tenantId,
    userId: input.userId,
    artifactKey: PHASE71_MASTER_ARTIFACT_KEY,
  });
  const phase72 = await getLatestArtifact({
    tenantId: input.tenantId,
    userId: input.userId,
    artifactKey: PHASE72_MASTER_ARTIFACT_KEY,
  });

  const phase71Locked = phase71?.status === 'locked';
  const phase72Locked = phase72?.status === 'locked';

  if (!phase71Locked) {
    if (byId.mvp_launch && byId.mvp_launch.status !== 'locked') {
      await setStageProgressStatus({
        tenantId: input.tenantId,
        userId: input.userId,
        stageId: 'mvp_launch',
        status: 'locked',
        currentStep: null,
        currentScreen: null,
      });
    }
    return getFounderStageProgress(input.tenantId, input.userId);
  }

  if (phase72Locked) {
    if (byId.mvp_launch && byId.mvp_launch.status !== 'complete') {
      await setStageProgressStatus({
        tenantId: input.tenantId,
        userId: input.userId,
        stageId: 'mvp_launch',
        status: 'complete',
        currentStep: 'measure',
        currentScreen: 'report',
      });
    }
    return getFounderStageProgress(input.tenantId, input.userId);
  }

  if (byId.mvp_launch && byId.mvp_launch.status === 'locked') {
    await setStageProgressStatus({
      tenantId: input.tenantId,
      userId: input.userId,
      stageId: 'mvp_launch',
      status: 'active',
      currentStep: 'homepage',
      currentScreen: 'explainer',
    });
  }

  return getFounderStageProgress(input.tenantId, input.userId);
}
