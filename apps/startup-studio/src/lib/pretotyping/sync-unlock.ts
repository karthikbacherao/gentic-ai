import { getLatestArtifact } from '@/lib/founder-fit/artifacts/store';
import {
  getFounderStageProgress,
  setStageProgressStatus,
} from '@/lib/founder-fit/progress';
import { PHASE5_MASTER_ARTIFACT_KEY } from '@/lib/hypothesis/artifacts/keys';
import { syncHypothesisUnlock } from '@/lib/hypothesis/sync-unlock';
import { PHASE6_MASTER_ARTIFACT_KEY } from '@/lib/pretotyping/artifacts/keys';

/**
 * Keep Pretotyping / MVP progress aligned with Phase 5 / Phase 6 locks.
 * - Phase 5 locked + Phase 6 not → pretotyping active
 * - Phase 6 master locked (future 6.3) → pretotyping complete, mvp active
 * - Locking 6.1/6.2 alone does NOT unlock MVP
 */
export async function syncPretotypingUnlock(input: {
  tenantId: string;
  userId: string;
}): Promise<Awaited<ReturnType<typeof getFounderStageProgress>>> {
  const progress = await syncHypothesisUnlock(input);
  const byId = Object.fromEntries(progress.map((row) => [row.stageId, row]));

  const phase5 = await getLatestArtifact({
    tenantId: input.tenantId,
    userId: input.userId,
    artifactKey: PHASE5_MASTER_ARTIFACT_KEY,
  });
  const phase6 = await getLatestArtifact({
    tenantId: input.tenantId,
    userId: input.userId,
    artifactKey: PHASE6_MASTER_ARTIFACT_KEY,
  });

  const phase5Locked = phase5?.status === 'locked';
  const phase6Locked = phase6?.status === 'locked';

  if (phase6Locked) {
    if (byId.pretotyping && byId.pretotyping.status !== 'complete') {
      await setStageProgressStatus({
        tenantId: input.tenantId,
        userId: input.userId,
        stageId: 'pretotyping',
        status: 'complete',
        currentStep: 'painted_door',
        currentScreen: 'report',
      });
    }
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
    return getFounderStageProgress(input.tenantId, input.userId);
  }

  if (phase5Locked) {
    if (byId.pretotyping && byId.pretotyping.status === 'locked') {
      await setStageProgressStatus({
        tenantId: input.tenantId,
        userId: input.userId,
        stageId: 'pretotyping',
        status: 'active',
        currentStep: 'icp_refinement',
        currentScreen: 'explainer',
      });
    }
    // Ensure MVP stays locked until Phase 6 master
    if (byId.mvp && byId.mvp.status === 'active') {
      await setStageProgressStatus({
        tenantId: input.tenantId,
        userId: input.userId,
        stageId: 'mvp',
        status: 'locked',
        currentStep: null,
        currentScreen: null,
      });
    }
  }

  return getFounderStageProgress(input.tenantId, input.userId);
}
