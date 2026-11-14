import { getLatestArtifact } from '@/lib/founder-fit/artifacts/store';
import {
  getFounderStageProgress,
  setStageProgressStatus,
} from '@/lib/founder-fit/progress';
import { PHASE5_MASTER_ARTIFACT_KEY } from '@/lib/hypothesis/artifacts/keys';
import { syncValidationUnlock } from '@/lib/problem-validation/sync-unlock';

/**
 * Keep Hypothesis / Pretotyping progress aligned with Phase 4 / Phase 5 locks.
 * - Phase 4 locked + Phase 5 not → hypothesis active
 * - Phase 5 locked → hypothesis complete, pretotyping active
 */
export async function syncHypothesisUnlock(input: {
  tenantId: string;
  userId: string;
}): Promise<Awaited<ReturnType<typeof getFounderStageProgress>>> {
  const progress = await syncValidationUnlock(input);
  const byId = Object.fromEntries(progress.map((row) => [row.stageId, row]));

  const phase5 = await getLatestArtifact({
    tenantId: input.tenantId,
    userId: input.userId,
    artifactKey: PHASE5_MASTER_ARTIFACT_KEY,
  });
  const phase5Locked = phase5?.status === 'locked';

  if (phase5Locked) {
    const hypothesis = byId.hypothesis;
    const pretotyping = byId.pretotyping;
    if (hypothesis && hypothesis.status !== 'complete') {
      await setStageProgressStatus({
        tenantId: input.tenantId,
        userId: input.userId,
        stageId: 'hypothesis',
        status: 'complete',
        currentStep: 'rat',
        currentScreen: 'report',
      });
    }
    if (pretotyping && pretotyping.status === 'locked') {
      await setStageProgressStatus({
        tenantId: input.tenantId,
        userId: input.userId,
        stageId: 'pretotyping',
        status: 'active',
        currentStep: null,
        currentScreen: 'explainer',
      });
    }
    return getFounderStageProgress(input.tenantId, input.userId);
  }

  // Phase 5 not locked — ensure pretotyping stays locked if somehow active without Phase 5
  const pretotyping = byId.pretotyping;
  if (pretotyping && pretotyping.status === 'active') {
    const hypothesis = byId.hypothesis;
    if (hypothesis?.status !== 'complete') {
      await setStageProgressStatus({
        tenantId: input.tenantId,
        userId: input.userId,
        stageId: 'pretotyping',
        status: 'locked',
        currentStep: null,
        currentScreen: null,
      });
    }
  }

  return getFounderStageProgress(input.tenantId, input.userId);
}
