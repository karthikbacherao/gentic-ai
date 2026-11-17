import { NextRequest, NextResponse } from 'next/server';
import { getLatestArtifact, lockArtifact, upsertDraftArtifact } from '@/lib/founder-fit/artifacts/store';
import { updateMvpCursor } from '@/lib/founder-fit/progress';
import { upsertFact } from '@/lib/workspace-memory/facts';
import {
  emptyStage711Draft,
  emptyStage712Draft,
  normalizeUserJourneys,
  recomputeFeatureCredits,
  stage712CandidatesDraftSchema,
  validateStage712ForLock,
  type FeatureCandidate,
  type Stage711BoundaryDraft,
  type Stage712CandidatesDraft,
} from '@/lib/mvp/artifacts/schemas';
import { STAGE711_ARTIFACT_KEY, STAGE712_ARTIFACT_KEY } from '@/lib/mvp/artifacts/keys';
import { loadPhase67Ingest } from '@/lib/mvp/ingest/phase6-ingest';
import { isScopingPathwayId } from '@/lib/mvp/pathways/types';
import { prereqJson, requireStage712Writable } from '@/lib/mvp/prerequisites';
import { resolveMvpProvider } from '@/lib/mvp/provider/resolve-provider';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function unwrapBoundary(
  artifact: Awaited<ReturnType<typeof getLatestArtifact>>,
): Stage711BoundaryDraft {
  if (!artifact) return emptyStage711Draft();
  const payload = artifact.payload as {
    draft?: Stage711BoundaryDraft;
    locked?: Stage711BoundaryDraft;
  };
  return { ...emptyStage711Draft(), ...(payload.locked || payload.draft || {}) };
}

function unwrapCandidates(
  artifact: Awaited<ReturnType<typeof getLatestArtifact>>,
): Stage712CandidatesDraft {
  if (!artifact) return emptyStage712Draft();
  const payload = artifact.payload as {
    draft?: Stage712CandidatesDraft;
    locked?: Stage712CandidatesDraft;
  };
  return { ...emptyStage712Draft(), ...(payload.locked || payload.draft || {}) };
}

export async function GET(request: NextRequest) {
  const gate = await requireStage712Writable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const boundaryArt = await getLatestArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    artifactKey: STAGE711_ARTIFACT_KEY,
  });
  if (boundaryArt?.status !== 'locked') {
    return NextResponse.json({ error: 'Lock boundary first' }, { status: 403 });
  }
  const boundary = unwrapBoundary(boundaryArt);
  const pathwayParam = request.nextUrl.searchParams.get('pathway');
  if (pathwayParam && isScopingPathwayId(pathwayParam) && pathwayParam !== boundary.pathwayId) {
    return NextResponse.json(
      {
        error:
          'Pathway change requires regenerating after updating boundary. Unlock/wipe boundary or confirm regenerate.',
        boundaryPathwayId: boundary.pathwayId,
      },
      { status: 400 },
    );
  }

  const ingest = await loadPhase67Ingest(user.tenantId, user.userId);
  const provider = resolveMvpProvider();
  const result = await provider.generateCandidates({ ingest, boundary });

  const draft: Stage712CandidatesDraft = {
    processStep: 'draft_journeys',
    pathwayId: boundary.pathwayId,
    features: recomputeFeatureCredits(result.data.features),
    journeys: normalizeUserJourneys(result.data.journeys),
    ratCoverage: result.data.ratCoverage,
  };

  await upsertDraftArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'mvp',
    artifactKey: STAGE712_ARTIFACT_KEY,
    payload: { draft },
  });

  await updateMvpCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'candidates',
    currentScreen: 'process',
  });

  return NextResponse.json({ draft, provider: result.provider });
}

export async function PUT(request: NextRequest) {
  const gate = await requireStage712Writable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const body = (await request.json().catch(() => ({}))) as { draft?: unknown };
  const parsed = stage712CandidatesDraftSchema.safeParse(body.draft ?? body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid candidates draft', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const base = parsed.data as Stage712CandidatesDraft;
  const draft: Stage712CandidatesDraft = {
    ...base,
    features: recomputeFeatureCredits(base.features as FeatureCandidate[]),
    journeys: normalizeUserJourneys(base.journeys),
  };

  await upsertDraftArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'mvp',
    artifactKey: STAGE712_ARTIFACT_KEY,
    payload: { draft },
  });

  await updateMvpCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'candidates',
    currentScreen: 'process',
  });

  return NextResponse.json({ draft });
}

export async function POST(request: NextRequest) {
  const gate = await requireStage712Writable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const body = (await request.json().catch(() => ({}))) as { draft?: unknown };
  const existing = unwrapCandidates(
    await getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: STAGE712_ARTIFACT_KEY,
    }),
  );
  const parsed = stage712CandidatesDraftSchema.safeParse(body.draft ?? existing);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid candidates draft', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const base = parsed.data as Stage712CandidatesDraft;
  const draft: Stage712CandidatesDraft = {
    ...base,
    features: recomputeFeatureCredits(base.features as FeatureCandidate[]),
    processStep: 'shortlist_features',
  };

  const err = validateStage712ForLock(draft);
  if (err) return NextResponse.json({ error: err }, { status: 400 });

  const lockedAt = new Date().toISOString();
  await lockArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'mvp',
    artifactKey: STAGE712_ARTIFACT_KEY,
    payload: { locked: { ...draft, lockedAt }, draft },
  });

  await upsertFact({
    tenantId: user.tenantId,
    userId: user.userId,
    factKey: 'mvp.feat_ids',
    namespace: 'mvp',
    value: draft.features.map((f) => f.featId),
    status: 'committed',
    sourceArtifactKey: STAGE712_ARTIFACT_KEY,
  });

  await updateMvpCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'candidates',
    currentScreen: 'report',
  });

  return NextResponse.json({ locked: draft, lockedAt });
}
