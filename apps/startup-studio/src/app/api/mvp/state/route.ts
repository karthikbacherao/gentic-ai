import { NextResponse } from 'next/server';
import { getLatestArtifact } from '@/lib/founder-fit/artifacts/store';
import { getFounderStageProgress } from '@/lib/founder-fit/progress';
import {
  emptyPrdDraft,
  emptyStage711Draft,
  emptyStage712Draft,
  emptyStage713Draft,
  recomputeScopeMeter,
  type PrdDraft,
  type Stage711BoundaryDraft,
  type Stage712CandidatesDraft,
  type Stage713ScopeReductionDraft,
} from '@/lib/mvp/artifacts/schemas';
import {
  PHASE71_MASTER_ARTIFACT_KEY,
  STAGE711_ARTIFACT_KEY,
  STAGE712_ARTIFACT_KEY,
  STAGE713_ARTIFACT_KEY,
} from '@/lib/mvp/artifacts/keys';
import { loadPhase67Ingest } from '@/lib/mvp/ingest/phase6-ingest';
import { prereqJson, requireMvpUnlocked } from '@/lib/mvp/prerequisites';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function draftFromArtifact<T>(
  artifact: Awaited<ReturnType<typeof getLatestArtifact>>,
  fallback: T,
): { draft: T; locked: boolean } {
  if (!artifact) return { draft: fallback, locked: false };
  const lockedStatus = artifact.status === 'locked';
  const payload = artifact.payload as { draft?: T; locked?: T } | T;
  // Prefer locked snapshot once the artifact is locked (Final PRD master lives there).
  const draft =
    lockedStatus &&
    payload &&
    typeof payload === 'object' &&
    'locked' in payload &&
    payload.locked
      ? ({ ...fallback, ...(payload.locked as object) } as T)
      : payload && typeof payload === 'object' && 'draft' in payload && payload.draft
        ? ({ ...fallback, ...(payload.draft as object) } as T)
        : payload && typeof payload === 'object' && 'locked' in payload && payload.locked
          ? ({ ...fallback, ...(payload.locked as object) } as T)
          : ({ ...fallback, ...(payload as object) } as T);
  return { draft, locked: lockedStatus };
}

export async function GET() {
  const gate = await requireMvpUnlocked();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const progress = await getFounderStageProgress(user.tenantId, user.userId);
  const mvp = progress.find((row) => row.stageId === 'mvp');
  const ingest = await loadPhase67Ingest(user.tenantId, user.userId);

  const [boundary, candidates, ruthless, phase71] = await Promise.all([
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: STAGE711_ARTIFACT_KEY,
    }),
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: STAGE712_ARTIFACT_KEY,
    }),
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: STAGE713_ARTIFACT_KEY,
    }),
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: PHASE71_MASTER_ARTIFACT_KEY,
    }),
  ]);

  const boundaryState = draftFromArtifact<Stage711BoundaryDraft>(
    boundary,
    emptyStage711Draft(),
  );
  const candidatesState = draftFromArtifact<Stage712CandidatesDraft>(
    candidates,
    emptyStage712Draft(),
  );
  const ruthlessState = draftFromArtifact<Stage713ScopeReductionDraft>(
    ruthless,
    emptyStage713Draft(),
  );
  const prdState = draftFromArtifact<PrdDraft>(phase71, emptyPrdDraft());

  const featuresForMeter =
    ruthlessState.draft.features.length > 0
      ? ruthlessState.draft.features
      : candidatesState.draft.features;
  const meter = recomputeScopeMeter(featuresForMeter, {
    buildCapDays: boundaryState.draft.buildCapDays,
    creditBudget: boundaryState.draft.creditBudget,
  });

  return NextResponse.json({
    mvp: {
      status: mvp?.status,
      currentStep: mvp?.currentStep,
      currentScreen: mvp?.currentScreen,
    },
    ingest: {
      phase6Locked: ingest.phase6Locked,
      hasCrHighPass: ingest.hasCrHighPass,
      landingPromiseClaims: ingest.landingPromiseClaims,
      finalIcps: ingest.finalIcps,
      top3Rats: ingest.top3Rats,
      founderArchetype: ingest.founderArchetype,
    },
    boundary: boundaryState,
    candidates: candidatesState,
    ruthlessEditor: ruthlessState,
    prd: { ...prdState, phase71Locked: phase71?.status === 'locked' },
    meter,
  });
}
