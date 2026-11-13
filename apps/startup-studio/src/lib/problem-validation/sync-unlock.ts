import { getLatestArtifact } from '@/lib/founder-fit/artifacts/store';
import {
  getFounderStageProgress,
  setStageProgressStatus,
} from '@/lib/founder-fit/progress';
import { PHASE3_MASTER_ARTIFACT_KEY } from '@/lib/market-research/artifacts/keys';
import { PHASE4_MASTER_ARTIFACT_KEY } from '@/lib/problem-validation/artifacts/keys';
import { syncMarketResearchUnlock } from '@/lib/market-research/sync-unlock';

/**
 * Keep Validation / Hypothesis progress aligned with locked Phase 3 / Phase 4 artifacts.
 * - Phase 3 locked + Phase 4 not locked → validation active
 * - Phase 4 locked → validation complete, hypothesis active
 *
 * Delegates Ideation→MR→Validation unlock to syncMarketResearchUnlock first.
 */
export async function syncValidationUnlock(input: {
  tenantId: string;
  userId: string;
}): Promise<Awaited<ReturnType<typeof getFounderStageProgress>>> {
  const progress = await syncMarketResearchUnlock(input);
  const byId = Object.fromEntries(progress.map((row) => [row.stageId, row]));

  const [phase3, phase4] = await Promise.all([
    getLatestArtifact({
      tenantId: input.tenantId,
      userId: input.userId,
      artifactKey: PHASE3_MASTER_ARTIFACT_KEY,
    }),
    getLatestArtifact({
      tenantId: input.tenantId,
      userId: input.userId,
      artifactKey: PHASE4_MASTER_ARTIFACT_KEY,
    }),
  ]);

  const phase3Locked = phase3?.status === 'locked';
  const phase4Locked = phase4?.status === 'locked';

  if (!phase3Locked) {
    return getFounderStageProgress(input.tenantId, input.userId);
  }

  if (phase4Locked) {
    const validation = byId.validation;
    const hypothesis = byId.hypothesis;
    if (validation && validation.status !== 'complete') {
      await setStageProgressStatus({
        tenantId: input.tenantId,
        userId: input.userId,
        stageId: 'validation',
        status: 'complete',
        currentStep: 'synthesis',
        currentScreen: 'report',
      });
    }
    if (hypothesis && hypothesis.status === 'locked') {
      await setStageProgressStatus({
        tenantId: input.tenantId,
        userId: input.userId,
        stageId: 'hypothesis',
        status: 'active',
        currentStep: null,
        currentScreen: 'explainer',
      });
    }
    return getFounderStageProgress(input.tenantId, input.userId);
  }

  // Phase 3 locked, Phase 4 not → ensure validation active; keep hypothesis locked.
  const validation = byId.validation;
  const hypothesis = byId.hypothesis;

  if (validation && validation.status === 'locked') {
    await setStageProgressStatus({
      tenantId: input.tenantId,
      userId: input.userId,
      stageId: 'validation',
      status: 'active',
      currentStep: validation.currentStep || 'icp',
      currentScreen: validation.currentScreen || 'explainer',
    });
  }

  if (hypothesis && hypothesis.status === 'active') {
    await setStageProgressStatus({
      tenantId: input.tenantId,
      userId: input.userId,
      stageId: 'hypothesis',
      status: 'locked',
      currentStep: null,
      currentScreen: null,
    });
  }

  return getFounderStageProgress(input.tenantId, input.userId);
}
