import { NextRequest, NextResponse } from 'next/server';
import { getLatestArtifact, lockArtifact, upsertDraftArtifact } from '@/lib/founder-fit/artifacts/store';
import {
  setStageProgressStatus,
  updateHypothesisCursor,
} from '@/lib/founder-fit/progress';
import { upsertFact } from '@/lib/workspace-memory/facts';
import {
  emptyFormulationDraft,
  FORMULATION_ARTIFACT_KEY,
  type FormulationDraft,
  type Stage51Formulation,
} from '@/lib/hypothesis/artifacts/formulation-schema';
import {
  emptyLeanCanvasDraft,
  CANVAS_ARTIFACT_KEY,
  type LeanCanvasDraft,
  type Stage52LeanCanvas,
} from '@/lib/hypothesis/artifacts/lean-canvas-schema';
import {
  emptyRatDraft,
  rankAssumptions,
  ratDraftSchema,
  validateRatTop3,
  type RatDraft,
} from '@/lib/hypothesis/artifacts/rat-schema';
import {
  phase5MasterSchema,
  PHASE5_MASTER_ARTIFACT_KEY,
} from '@/lib/hypothesis/artifacts/phase5-master-schema';
import { evaluatePhase5ExitGate } from '@/lib/hypothesis/gate/exit-gate';
import { loadPhase4Ingest } from '@/lib/hypothesis/ingest/phase4-ingest';
import {
  prereqJson,
  requireRatWritable,
} from '@/lib/hypothesis/prerequisites';
import { resolveHypothesisProvider } from '@/lib/hypothesis/provider/resolve-provider';
import { syncHypothesisUnlock } from '@/lib/hypothesis/sync-unlock';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function lockedFormulation(
  artifact: Awaited<ReturnType<typeof getLatestArtifact>>,
): FormulationDraft | null {
  if (!artifact || artifact.status !== 'locked') return null;
  const payload = artifact.payload as { locked?: Stage51Formulation };
  if (!payload.locked) return null;
  return {
    ...emptyFormulationDraft(),
    hypothesisPathwayId: payload.locked.hypothesisPathwayId,
    pathwayOverrideReason: payload.locked.pathwayOverrideReason,
    painFeatureMatrix: payload.locked.painFeatureMatrix,
    phase4GuardrailsAcknowledged: payload.locked.phase4GuardrailsAcknowledged,
    a1: payload.locked.a1,
    a2: payload.locked.a2,
    a3: payload.locked.a3,
  };
}

function lockedCanvas(
  artifact: Awaited<ReturnType<typeof getLatestArtifact>>,
): LeanCanvasDraft | null {
  if (!artifact || artifact.status !== 'locked') return null;
  const payload = artifact.payload as { locked?: Stage52LeanCanvas };
  if (!payload.locked) return null;
  return {
    ...emptyLeanCanvasDraft(),
    businessPathwayId: payload.locked.businessPathwayId,
    pathwayOverrideReason: payload.locked.pathwayOverrideReason,
    formulationRef: payload.locked.formulationRef,
    b1: payload.locked.b1,
    b2: payload.locked.b2,
    b3: payload.locked.b3,
    b4: payload.locked.b4,
  };
}

/** Extract RATs via provider */
export async function GET() {
  const gate = await requireRatWritable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const [formulationArt, canvasArt] = await Promise.all([
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: FORMULATION_ARTIFACT_KEY,
    }),
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: CANVAS_ARTIFACT_KEY,
    }),
  ]);
  const formulation = lockedFormulation(formulationArt);
  const canvas = lockedCanvas(canvasArt);
  if (!formulation || !canvas) {
    return NextResponse.json(
      { error: 'Formulation and business model must be locked first' },
      { status: 403 },
    );
  }

  const ingest = await loadPhase4Ingest(user.tenantId, user.userId);
  const provider = resolveHypothesisProvider();
  const result = await provider.extractRats({ ingest, formulation, canvas });
  const ranked = rankAssumptions(result.data);
  const draft: RatDraft = {
    assumptions: ranked,
    top3AssumptionIds: ranked.slice(0, 3).map((a) => a.id),
    backlogAssumptionIds: ranked.slice(3).map((a) => a.id),
  };

  await upsertDraftArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'hypothesis',
    artifactKey: PHASE5_MASTER_ARTIFACT_KEY,
    payload: { draft },
  });

  const gatePreview = evaluatePhase5ExitGate({ formulation, canvas, rat: draft, ingest });

  await updateHypothesisCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'rat',
    currentScreen: 'form',
  });

  return NextResponse.json({
    draft,
    providerId: result.providerId,
    model: result.model,
    gatePreview: gatePreview.criteria,
  });
}

export async function PUT(request: NextRequest) {
  const gate = await requireRatWritable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const body = (await request.json()) as { draft?: unknown };
  const parsed = ratDraftSchema.safeParse(body.draft ?? body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid RAT draft', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const draft: RatDraft = {
    ...parsed.data,
    assumptions: rankAssumptions(parsed.data.assumptions),
  };

  await upsertDraftArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'hypothesis',
    artifactKey: PHASE5_MASTER_ARTIFACT_KEY,
    payload: { draft },
  });

  return NextResponse.json({ draft });
}

/** Lock Phase 5 master + unlock pretotyping */
export async function POST(request: NextRequest) {
  const gate = await requireRatWritable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const body = (await request.json().catch(() => ({}))) as { draft?: unknown };
  const existing = await getLatestArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    artifactKey: PHASE5_MASTER_ARTIFACT_KEY,
  });
  const payload = existing?.payload as { draft?: RatDraft } | undefined;
  const draft = body.draft
    ? ratDraftSchema.parse(body.draft)
    : { ...emptyRatDraft(), ...(payload?.draft || {}) };

  const ratError = validateRatTop3(draft);
  if (ratError) return NextResponse.json({ error: ratError }, { status: 400 });

  const [formulationArt, canvasArt] = await Promise.all([
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: FORMULATION_ARTIFACT_KEY,
    }),
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: CANVAS_ARTIFACT_KEY,
    }),
  ]);
  const formulation = lockedFormulation(formulationArt);
  const canvas = lockedCanvas(canvasArt);
  if (!formulation || !canvas) {
    return NextResponse.json(
      { error: 'Formulation and business model must be locked first' },
      { status: 403 },
    );
  }

  const ingest = await loadPhase4Ingest(user.tenantId, user.userId);
  const verdict = evaluatePhase5ExitGate({ formulation, canvas, rat: draft, ingest });
  if (!verdict.passed) {
    return NextResponse.json(
      { error: 'Exit gate failed', criteria: verdict.criteria },
      { status: 400 },
    );
  }

  const primaryVariant = formulation.a1?.variants.find((v) => v.isPrimary)?.id
    || formulation.a1?.variants[0]?.id;

  const locked = {
    status: 'COMPLETED & LOCKED' as const,
    schemaVersion: '5.1.0' as const,
    selectedPathways: {
      hypothesisPathwayId: formulation.hypothesisPathwayId,
      businessPathwayId: canvas.businessPathwayId,
    },
    formulationRef: FORMULATION_ARTIFACT_KEY,
    canvasRef: CANVAS_ARTIFACT_KEY,
    assumptions: draft.assumptions,
    top3AssumptionIds: draft.top3AssumptionIds,
    backlogAssumptionIds: draft.backlogAssumptionIds,
    stageGateVerdict: {
      passed: true as const,
      criteria: verdict.criteria,
    },
    phase6Handoff: {
      unlockedPhase: 'PHASE_6_CUSTOMER_VALIDATION_LANDING_FAKE_DOOR' as const,
      lockIdeTabRemainsActive: true as const,
      xyz: formulation.a1?.masterHypothesis,
      primaryVariantId: primaryVariant,
      top3RatIds: draft.top3AssumptionIds,
      designPartnerPoolSize: ingest.designPartnerWarmPoolSize,
    },
    phase6Gateway: {
      status: 'UNLOCKED' as const,
      nextPhase: 'pretotyping' as const,
    },
    lockedAt: new Date().toISOString(),
  };

  const parsed = phase5MasterSchema.safeParse(locked);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Phase 5 lock failed validation', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  await lockArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'hypothesis',
    artifactKey: PHASE5_MASTER_ARTIFACT_KEY,
    payload: { draft, locked: parsed.data },
  });

  await setStageProgressStatus({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'hypothesis',
    status: 'complete',
    currentStep: 'rat',
    currentScreen: 'report',
  });
  await setStageProgressStatus({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'pretotyping',
    status: 'active',
    currentStep: null,
    currentScreen: 'explainer',
  });

  await Promise.all([
    upsertFact({
      tenantId: user.tenantId,
      userId: user.userId,
      factKey: 'hypothesis.pathway.hypothesis_id',
      namespace: 'hypothesis',
      value: formulation.hypothesisPathwayId,
      status: 'committed',
      sourceArtifactKey: PHASE5_MASTER_ARTIFACT_KEY,
    }),
    upsertFact({
      tenantId: user.tenantId,
      userId: user.userId,
      factKey: 'hypothesis.pathway.business_id',
      namespace: 'hypothesis',
      value: canvas.businessPathwayId,
      status: 'committed',
      sourceArtifactKey: PHASE5_MASTER_ARTIFACT_KEY,
    }),
    upsertFact({
      tenantId: user.tenantId,
      userId: user.userId,
      factKey: 'hypothesis.rat.top3_ids',
      namespace: 'hypothesis',
      value: draft.top3AssumptionIds,
      status: 'committed',
      sourceArtifactKey: PHASE5_MASTER_ARTIFACT_KEY,
    }),
    upsertFact({
      tenantId: user.tenantId,
      userId: user.userId,
      factKey: 'gate.phase6.unlocked',
      namespace: 'gate',
      value: true,
      status: 'committed',
      sourceArtifactKey: PHASE5_MASTER_ARTIFACT_KEY,
    }),
    upsertFact({
      tenantId: user.tenantId,
      userId: user.userId,
      factKey: 'gate.lock_ide_tab',
      namespace: 'gate',
      value: true,
      status: 'committed',
      sourceArtifactKey: PHASE5_MASTER_ARTIFACT_KEY,
    }),
  ]);

  await syncHypothesisUnlock({ tenantId: user.tenantId, userId: user.userId });

  return NextResponse.json({ locked: parsed.data });
}
