import { getLatestArtifact } from '@/lib/founder-fit/artifacts/store';
import {
  getFounderStageProgress,
  setStageProgressStatus,
} from '@/lib/founder-fit/progress';
import { PHASE2_MASTER_ARTIFACT_KEY } from '@/lib/ideation/artifacts/phase2-master-schema';
import { PHASE3_MASTER_ARTIFACT_KEY } from '@/lib/market-research/artifacts/keys';

/**
 * Keep stage progress aligned with locked artifacts after the Ideation → Market Research cutover.
 * - Phase 2 locked + Phase 3 not locked → market_research active, validation locked
 * - Phase 3 locked → market_research complete, validation active
 *
 * Idempotent; safe to call from dashboard layout for every request.
 */
export async function syncMarketResearchUnlock(input: {
  tenantId: string;
  userId: string;
}): Promise<Awaited<ReturnType<typeof getFounderStageProgress>>> {
  const progress = await getFounderStageProgress(input.tenantId, input.userId);
  const byId = Object.fromEntries(progress.map((row) => [row.stageId, row]));

  const [phase2, phase3] = await Promise.all([
    getLatestArtifact({
      tenantId: input.tenantId,
      userId: input.userId,
      artifactKey: PHASE2_MASTER_ARTIFACT_KEY,
    }),
    getLatestArtifact({
      tenantId: input.tenantId,
      userId: input.userId,
      artifactKey: PHASE3_MASTER_ARTIFACT_KEY,
    }),
  ]);

  const phase2Locked = phase2?.status === 'locked';
  const phase3Locked = phase3?.status === 'locked';

  if (!phase2Locked) {
    return progress;
  }

  if (phase3Locked) {
    const mr = byId.market_research;
    const validation = byId.validation;
    if (mr && mr.status !== 'complete') {
      await setStageProgressStatus({
        tenantId: input.tenantId,
        userId: input.userId,
        stageId: 'market_research',
        status: 'complete',
        currentStep: 'sizing',
        currentScreen: 'report',
      });
    }
    if (validation && validation.status === 'locked') {
      await setStageProgressStatus({
        tenantId: input.tenantId,
        userId: input.userId,
        stageId: 'validation',
        status: 'active',
        currentStep: null,
        currentScreen: 'explainer',
      });
    }
    return getFounderStageProgress(input.tenantId, input.userId);
  }

  // Phase 2 done, Phase 3 not locked → unlock Market Research; keep Validation locked.
  const mr = byId.market_research;
  const validation = byId.validation;
  const ideation = byId.ideation;

  if (ideation && ideation.status !== 'complete') {
    await setStageProgressStatus({
      tenantId: input.tenantId,
      userId: input.userId,
      stageId: 'ideation',
      status: 'complete',
      currentStep: 'hypotheses',
      currentScreen: 'report',
    });
  }

  if (!mr || mr.status === 'locked') {
    await setStageProgressStatus({
      tenantId: input.tenantId,
      userId: input.userId,
      stageId: 'market_research',
      status: 'active',
      currentStep: mr?.currentStep || 'scope',
      currentScreen: mr?.currentScreen || 'explainer',
    });
  }

  // Pre-cutover demos may have unlocked Validation early — re-lock until Phase 3.
  if (validation && validation.status === 'active') {
    await setStageProgressStatus({
      tenantId: input.tenantId,
      userId: input.userId,
      stageId: 'validation',
      status: 'locked',
      currentStep: null,
      currentScreen: null,
    });
  }

  return getFounderStageProgress(input.tenantId, input.userId);
}
