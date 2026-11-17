import { NextRequest, NextResponse } from 'next/server';
import { getLatestArtifact, lockArtifact, upsertDraftArtifact } from '@/lib/founder-fit/artifacts/store';
import { updateMvpCursor } from '@/lib/founder-fit/progress';
import {
  emptyStage711Draft,
  emptyStage712Draft,
  emptyStage713Draft,
  recomputeFeatureCredits,
  recomputeScopeMeter,
  shortlistedFeatures,
  stage713ScopeReductionDraftSchema,
  validateStage713ForLock,
  type FeatureCandidate,
  type Stage711BoundaryDraft,
  type Stage712CandidatesDraft,
  type Stage713ScopeReductionDraft,
} from '@/lib/mvp/artifacts/schemas';
import {
  STAGE711_ARTIFACT_KEY,
  STAGE712_ARTIFACT_KEY,
  STAGE713_ARTIFACT_KEY,
} from '@/lib/mvp/artifacts/keys';
import { prereqJson, requireStage713Writable } from '@/lib/mvp/prerequisites';
import { resolveMvpProvider } from '@/lib/mvp/provider/resolve-provider';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function unwrap<T>(
  artifact: Awaited<ReturnType<typeof getLatestArtifact>>,
  fallback: T,
): T {
  if (!artifact) return fallback;
  const payload = artifact.payload as { draft?: T; locked?: T };
  return { ...fallback, ...(payload.locked || payload.draft || {}) };
}

async function loadBoundaryAndCandidates(tenantId: string, userId: string) {
  const [b, c] = await Promise.all([
    getLatestArtifact({ tenantId, userId, artifactKey: STAGE711_ARTIFACT_KEY }),
    getLatestArtifact({ tenantId, userId, artifactKey: STAGE712_ARTIFACT_KEY }),
  ]);
  return {
    boundary: unwrap(b, emptyStage711Draft()) as Stage711BoundaryDraft,
    candidates: unwrap(c, emptyStage712Draft()) as Stage712CandidatesDraft,
  };
}

/** GET: seed ruthless draft from locked candidates + generate crack-checks */
export async function GET() {
  const gate = await requireStage713Writable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const { boundary, candidates } = await loadBoundaryAndCandidates(
    user.tenantId,
    user.userId,
  );
  const features = recomputeFeatureCredits(shortlistedFeatures(candidates.features));
  const meter = recomputeScopeMeter(features, {
    buildCapDays: boundary.buildCapDays,
    creditBudget: boundary.creditBudget,
  });
  const provider = resolveMvpProvider();
  const cracks = await provider.generateCrackChecks({
    features,
    journeys: candidates.journeys.filter((j) => j.approved),
  });

  const draft: Stage713ScopeReductionDraft = {
    ...emptyStage713Draft(),
    processStep: 'moscow',
    pathwayId: boundary.pathwayId,
    features,
    ...meter,
    crackChecks: cracks.data,
    cutRationaleByFeatId: {},
  };

  await upsertDraftArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'mvp',
    artifactKey: STAGE713_ARTIFACT_KEY,
    payload: { draft },
  });

  await updateMvpCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'ruthless_editor',
    currentScreen: 'process',
  });

  return NextResponse.json({ draft, provider: cracks.provider });
}

export async function PUT(request: NextRequest) {
  const gate = await requireStage713Writable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const body = (await request.json().catch(() => ({}))) as {
    draft?: unknown;
    refreshCrackChecks?: boolean;
  };
  const parsed = stage713ScopeReductionDraftSchema.safeParse(body.draft ?? body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid ruthless-editor draft', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { boundary, candidates } = await loadBoundaryAndCandidates(
    user.tenantId,
    user.userId,
  );
  const base = parsed.data as Stage713ScopeReductionDraft;
  const features = recomputeFeatureCredits(base.features as FeatureCandidate[]);
  const meter = recomputeScopeMeter(features, {
    buildCapDays: boundary.buildCapDays,
    creditBudget: boundary.creditBudget,
  });

  let crackChecks = base.crackChecks;
  if (body.refreshCrackChecks || !crackChecks.length) {
    const provider = resolveMvpProvider();
    crackChecks = (
      await provider.generateCrackChecks({
        features,
        journeys: candidates.journeys,
      })
    ).data;
  }

  const draft: Stage713ScopeReductionDraft = {
    ...base,
    features,
    ...meter,
    crackChecks,
    pathwayId: boundary.pathwayId,
  };

  await upsertDraftArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'mvp',
    artifactKey: STAGE713_ARTIFACT_KEY,
    payload: { draft },
  });

  await updateMvpCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'ruthless_editor',
    currentScreen: 'process',
  });

  return NextResponse.json({ draft });
}

export async function POST(request: NextRequest) {
  const gate = await requireStage713Writable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const body = (await request.json().catch(() => ({}))) as { draft?: unknown };
  const existing = unwrap(
    await getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: STAGE713_ARTIFACT_KEY,
    }),
    emptyStage713Draft(),
  ) as Stage713ScopeReductionDraft;

  const parsed = stage713ScopeReductionDraftSchema.safeParse(body.draft ?? existing);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid ruthless-editor draft', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { boundary } = await loadBoundaryAndCandidates(user.tenantId, user.userId);
  const base = parsed.data as Stage713ScopeReductionDraft;
  const features = recomputeFeatureCredits(base.features as FeatureCandidate[]);
  const meter = recomputeScopeMeter(features, {
    buildCapDays: boundary.buildCapDays,
    creditBudget: boundary.creditBudget,
  });
  const draft: Stage713ScopeReductionDraft = {
    ...base,
    features,
    ...meter,
    processStep: 'approve_cuts',
  };

  const err = validateStage713ForLock(draft, boundary);
  if (err) return NextResponse.json({ error: err }, { status: 400 });

  const lockedAt = new Date().toISOString();
  await lockArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'mvp',
    artifactKey: STAGE713_ARTIFACT_KEY,
    payload: { locked: { ...draft, lockedAt }, draft },
  });

  await updateMvpCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'ruthless_editor',
    currentScreen: 'report',
  });

  return NextResponse.json({ locked: draft, lockedAt });
}
