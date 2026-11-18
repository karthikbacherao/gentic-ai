import { getLatestArtifact } from '@/lib/founder-fit/artifacts/store';
import {
  getFounderStageProgress,
  setStageProgressStatus,
} from '@/lib/founder-fit/progress';
import { PHASE6_MASTER_ARTIFACT_KEY } from '@/lib/pretotyping/artifacts/keys';
import { syncPretotypingUnlock } from '@/lib/pretotyping/sync-unlock';
import { PHASE71_MASTER_ARTIFACT_KEY } from '@/lib/mvp/artifacts/keys';

/**
 * Keep MVP progress aligned with Phase 6 / Phase 7.1 locks.
 * - Phase 6 locked + Phase 7.1 not → mvp active
 * - Phase 7.1 master locked → mvp complete (MVP Launch tab unlocked via syncMvpLaunchUnlock)
 */
export async function syncMvpUnlock(input: {
  tenantId: string;
  userId: string;
}): Promise<Awaited<ReturnType<typeof getFounderStageProgress>>> {
  const progress = await syncPretotypingUnlock(input);
  const byId = Object.fromEntries(progress.map((row) => [row.stageId, row]));

  const phase6 = await getLatestArtifact({
    tenantId: input.tenantId,
    userId: input.userId,
    artifactKey: PHASE6_MASTER_ARTIFACT_KEY,
  });
  const phase71 = await getLatestArtifact({
    tenantId: input.tenantId,
    userId: input.userId,
    artifactKey: PHASE71_MASTER_ARTIFACT_KEY,
  });

  const phase6Locked = phase6?.status === 'locked';
  const phase71Locked = phase71?.status === 'locked';

  if (phase71Locked) {
    if (byId.mvp && byId.mvp.status !== 'complete') {
      await setStageProgressStatus({
        tenantId: input.tenantId,
        userId: input.userId,
        stageId: 'mvp',
        status: 'complete',
        currentStep: 'prd',
        currentScreen: 'report',
      });
    }
    return getFounderStageProgress(input.tenantId, input.userId);
  }

  if (phase6Locked) {
    if (byId.mvp && byId.mvp.status === 'locked') {
      await setStageProgressStatus({
        tenantId: input.tenantId,
        userId: input.userId,
        stageId: 'mvp',
        status: 'active',
        currentStep: 'boundary',
        currentScreen: 'explainer',
      });
    }
  }

  return getFounderStageProgress(input.tenantId, input.userId);
}
