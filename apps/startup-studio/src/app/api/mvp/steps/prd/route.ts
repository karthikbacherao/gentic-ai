import { NextRequest, NextResponse } from 'next/server';
import { getLatestArtifact, lockArtifact, upsertDraftArtifact } from '@/lib/founder-fit/artifacts/store';
import { updateMvpCursor } from '@/lib/founder-fit/progress';
import { upsertFact } from '@/lib/workspace-memory/facts';
import {
  approvedJourneys,
  emptyPrdDraft,
  emptyStage711Draft,
  emptyStage712Draft,
  emptyStage713Draft,
  phase71MasterSchema,
  prdDraftSchema,
  recomputeFeatureCredits,
  shortlistedFeatures,
  validatePrdForLock,
  type FeatureCandidate,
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
import { prereqJson, requirePrdWritable } from '@/lib/mvp/prerequisites';
import { resolveMvpProvider } from '@/lib/mvp/provider/resolve-provider';
import { syncMvpUnlock } from '@/lib/mvp/sync-unlock';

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

/** GET: seed PRD draft from ruthless + boundary */
export async function GET() {
  const gate = await requirePrdWritable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const [b, c, r] = await Promise.all([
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
  ]);

  const boundary = unwrap(b, emptyStage711Draft()) as Stage711BoundaryDraft;
  const candidates = unwrap(c, emptyStage712Draft()) as Stage712CandidatesDraft;
  const ruthless = unwrap(r, emptyStage713Draft()) as Stage713ScopeReductionDraft;
  const ingest = await loadPhase67Ingest(user.tenantId, user.userId);

  const features = recomputeFeatureCredits(
    ruthless.features.length
      ? ruthless.features
      : shortlistedFeatures(candidates.features),
  );
  const journeys =
    approvedJourneys(candidates.journeys).length > 0
      ? approvedJourneys(candidates.journeys)
      : candidates.journeys;
  const provider = resolveMvpProvider();
  const nfr = {
    accuracyNotes: 'Match painted-door promise fidelity for Soft Launch cohort.',
    unitEconomicsCeiling: 'Concierge ops load tracked separately from eng credits.',
    securityNotes: 'PII minimized; Soft Launch invite-only.',
    telemetryEvents: [
      { event: 'mvp_activation', purpose: 'Aha! completion' },
      { event: 'mvp_retention_d7', purpose: 'Week-1 return' },
    ],
  };
  const releaseName = 'MVP v1.0';
  const md = await provider.derivePrdMarkdown({
    boundary,
    features,
    journeys,
    nfr,
    releaseName,
  });

  const draft: PrdDraft = {
    ...emptyPrdDraft(),
    processStep: 'release_goals',
    pathwayId: boundary.pathwayId,
    releaseName,
    beachheadIcpIds: ingest.finalIcps.map((i) => i.icpId),
    creditBudget: boundary.creditBudget,
    buildTimeBoxDays: boundary.buildCapDays,
    activationGoals: [
      'Complete core happy-path journey within Soft Launch window',
      boundary.validatedLearningGoal,
    ].filter(Boolean),
    retentionGoals: ['Return within 7 days after first Aha!'],
    explicitNonGoals: features
      .filter((f) => f.moscow === 'wont' || f.targetRelease !== 'v1.0')
      .map((f) => `${f.featId}: ${f.name}`),
    journeys,
    features,
    nfr,
    executiveMemoMarkdown: boundary.executiveMemoMarkdown,
    prdMarkdown: md.data,
  };

  await upsertDraftArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'mvp',
    artifactKey: PHASE71_MASTER_ARTIFACT_KEY,
    payload: { draft },
  });

  await updateMvpCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'prd',
    currentScreen: 'process',
  });

  return NextResponse.json({ draft, provider: md.provider });
}

export async function PUT(request: NextRequest) {
  const gate = await requirePrdWritable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const body = (await request.json().catch(() => ({}))) as { draft?: unknown };
  const parsed = prdDraftSchema.safeParse(body.draft ?? body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid PRD draft', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const base = parsed.data as PrdDraft;
  const draft: PrdDraft = {
    ...base,
    features: recomputeFeatureCredits(base.features as FeatureCandidate[]),
  };

  await upsertDraftArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'mvp',
    artifactKey: PHASE71_MASTER_ARTIFACT_KEY,
    payload: { draft },
  });

  await updateMvpCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'prd',
    currentScreen: 'process',
  });

  return NextResponse.json({ draft });
}

export async function POST(request: NextRequest) {
  const gate = await requirePrdWritable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const body = (await request.json().catch(() => ({}))) as { draft?: unknown };
  const existing = unwrap(
    await getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: PHASE71_MASTER_ARTIFACT_KEY,
    }),
    emptyPrdDraft(),
  ) as PrdDraft;

  const parsed = prdDraftSchema.safeParse(body.draft ?? existing);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid PRD draft', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const boundary = unwrap(
    await getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: STAGE711_ARTIFACT_KEY,
    }),
    emptyStage711Draft(),
  ) as Stage711BoundaryDraft;

  const base = parsed.data as PrdDraft;
  const draft: PrdDraft = {
    ...base,
    features: recomputeFeatureCredits(base.features as FeatureCandidate[]),
  };

  const err = validatePrdForLock(draft, boundary);
  if (err) return NextResponse.json({ error: err }, { status: 400 });

  const provider = resolveMvpProvider();
  const md = await provider.derivePrdMarkdown({
    boundary,
    features: draft.features,
    journeys: draft.journeys,
    nfr: draft.nfr,
    releaseName: draft.releaseName,
  });

  const lockedAt = new Date().toISOString();
  const master = phase71MasterSchema.parse({
    status: 'COMPLETED & LOCKED',
    pathwayId: draft.pathwayId,
    releaseName: draft.releaseName,
    beachheadIcpIds: draft.beachheadIcpIds,
    creditBudget: draft.creditBudget,
    buildTimeBoxDays: draft.buildTimeBoxDays,
    activationGoals: draft.activationGoals,
    retentionGoals: draft.retentionGoals,
    explicitNonGoals: draft.explicitNonGoals,
    journeys: draft.journeys,
    features: draft.features,
    nfr: draft.nfr,
    phase72Gateway: { status: 'UNLOCKED', nextPhase: 'soft_launch' },
    lockIdeTabRemainsActive: true,
    startBuildRequired: true,
    lockedAt,
    executiveMemoMarkdown: draft.executiveMemoMarkdown,
    prdMarkdown: md.data,
  });

  await lockArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'mvp',
    artifactKey: PHASE71_MASTER_ARTIFACT_KEY,
    payload: { locked: master, draft },
  });

  await upsertFact({
    tenantId: user.tenantId,
    userId: user.userId,
    factKey: 'mvp.phase71_locked',
    namespace: 'mvp',
    value: true,
    status: 'committed',
    sourceArtifactKey: PHASE71_MASTER_ARTIFACT_KEY,
  });
  await upsertFact({
    tenantId: user.tenantId,
    userId: user.userId,
    factKey: 'mvp.soft_launch_gateway',
    namespace: 'mvp',
    value: 'UNLOCKED',
    status: 'committed',
    sourceArtifactKey: PHASE71_MASTER_ARTIFACT_KEY,
  });

  await syncMvpUnlock({ tenantId: user.tenantId, userId: user.userId });

  await updateMvpCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'prd',
    currentScreen: 'report',
  });

  return NextResponse.json({ locked: master, lockedAt });
}
