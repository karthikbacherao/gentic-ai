import { NextRequest, NextResponse } from 'next/server';
import { getLatestArtifact, lockArtifact, upsertDraftArtifact } from '@/lib/founder-fit/artifacts/store';
import {
  setStageProgressStatus,
  updateValidationCursor,
} from '@/lib/founder-fit/progress';
import {
  BOARD_ARTIFACT_KEY,
  ICP_ARTIFACT_KEY,
  PHASE4_MASTER_ARTIFACT_KEY,
  PLAYBOOK_ARTIFACT_KEY,
  VALIDATION_STAGE_ID,
} from '@/lib/problem-validation/artifacts/keys';
import {
  emptyBoardDraft,
  type BoardDraft,
} from '@/lib/problem-validation/artifacts/board-schema';
import {
  emptySynthesisDraft,
  phase4MasterSchema,
  synthesisDraftSchema,
  type SynthesisDraft,
} from '@/lib/problem-validation/artifacts/phase4-master-schema';
import { evaluateExitGate } from '@/lib/problem-validation/gate/exit-gate';
import { loadValidationIngest } from '@/lib/problem-validation/ingest/phase1-2-3-ingest';
import { synthesizeJtbdFromInterviews } from '@/lib/problem-validation/synthesis/jtbd-from-interviews';
import {
  prereqJson,
  requireSynthesisWritable,
  requireValidationUnlocked,
} from '@/lib/problem-validation/prerequisites';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function boardFromArtifact(
  artifact: Awaited<ReturnType<typeof getLatestArtifact>>,
): BoardDraft | null {
  if (!artifact) return null;
  const payload = artifact.payload as { draft?: BoardDraft; locked?: BoardDraft } | BoardDraft;
  if (payload && typeof payload === 'object' && 'locked' in payload && payload.locked) {
    return { ...emptyBoardDraft(), ...payload.locked };
  }
  if (payload && typeof payload === 'object' && 'draft' in payload && payload.draft) {
    return { ...emptyBoardDraft(), ...payload.draft };
  }
  if (payload && typeof payload === 'object' && 'interviews' in payload) {
    return { ...emptyBoardDraft(), ...(payload as BoardDraft) };
  }
  return null;
}

function annualizedExtractedLoss(board: BoardDraft): number {
  let sum = 0;
  for (const row of board.interviews.filter((i) => i.momTestPass)) {
    if (row.evidence?.hardCostUsd != null) sum += row.evidence.hardCostUsd;
  }
  // Treat sum of observed deal/lease costs as a rough annual proxy when multiple calls exist
  return sum;
}

/** Generate JTBD draft + preview exit gate */
export async function GET() {
  const gate = await requireValidationUnlocked();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const boardArt = await getLatestArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    artifactKey: BOARD_ARTIFACT_KEY,
  });
  if (boardArt?.status !== 'locked') {
    return NextResponse.json({ error: 'Validation Board must be locked first' }, { status: 403 });
  }
  const board = boardFromArtifact(boardArt);
  if (!board) {
    return NextResponse.json({ error: 'Board payload missing' }, { status: 400 });
  }

  const draft = synthesizeJtbdFromInterviews(board.interviews);
  const ctx = await loadValidationIngest(user.tenantId, user.userId);
  const founderLoss =
    board.founderConfirmedAnnualLossUsd?.min != null &&
    board.founderConfirmedAnnualLossUsd?.max != null
      ? {
          min: board.founderConfirmedAnnualLossUsd.min,
          max: board.founderConfirmedAnnualLossUsd.max,
        }
      : draft.founderConfirmedAnnualLossUsd?.min != null &&
          draft.founderConfirmedAnnualLossUsd?.max != null
        ? {
            min: draft.founderConfirmedAnnualLossUsd.min,
            max: draft.founderConfirmedAnnualLossUsd.max,
          }
        : undefined;
  const gatePreview = evaluateExitGate({
    rollups: board.rollups || {
      callsCompleted: 0,
      passedMomTestCount: 0,
      rejectedCount: 0,
      outOfNetworkPassedCount: 0,
      outOfNetworkRatioPercent: 0,
      strongPainPercentAmongPassed: 0,
      artifactsSecuredCount: 0,
      pilotOptInCount: 0,
      disqualifiedSegmentIds: [],
    },
    frictions: draft.universalFrictionPoints,
    interviewFloor: ctx.interviewFloor,
    targetAcvFloorUsd: ctx.targetAcvFloorUsd,
    extractedAnnualLossUsd: annualizedExtractedLoss(board),
    founderConfirmedAnnualLossUsd: founderLoss,
  });

  return NextResponse.json({ draft, gatePreview, boardRollups: board.rollups });
}

export async function PUT(request: NextRequest) {
  const gate = await requireSynthesisWritable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = synthesisDraftSchema.safeParse(
    typeof body === 'object' && body && 'draft' in body
      ? (body as { draft: unknown }).draft
      : body,
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid synthesis draft', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  await upsertDraftArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: VALIDATION_STAGE_ID,
    artifactKey: PHASE4_MASTER_ARTIFACT_KEY,
    payload: { draft: parsed.data },
  });

  await updateValidationCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'synthesis',
    currentScreen: 'form',
  });

  return NextResponse.json({ draft: parsed.data });
}

export async function POST(request: NextRequest) {
  try {
  const gate = await requireSynthesisWritable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const draftParsed = synthesisDraftSchema.safeParse(
    typeof body === 'object' && body && 'draft' in body
      ? (body as { draft: unknown }).draft
      : body,
  );
  if (!draftParsed.success) {
    return NextResponse.json(
      { error: 'Invalid synthesis draft', details: draftParsed.error.flatten() },
      { status: 400 },
    );
  }
  const draft: SynthesisDraft = {
    ...emptySynthesisDraft(),
    ...draftParsed.data,
  };

  const boardArt = await getLatestArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    artifactKey: BOARD_ARTIFACT_KEY,
  });
  const board = boardFromArtifact(boardArt);
  if (!board?.rollups) {
    return NextResponse.json({ error: 'Board rollups required' }, { status: 400 });
  }

  const ctx = await loadValidationIngest(user.tenantId, user.userId);
  const founderLoss =
    draft.founderConfirmedAnnualLossUsd?.min != null &&
    draft.founderConfirmedAnnualLossUsd?.max != null
      ? {
          min: draft.founderConfirmedAnnualLossUsd.min,
          max: draft.founderConfirmedAnnualLossUsd.max,
        }
      : board.founderConfirmedAnnualLossUsd?.min != null &&
          board.founderConfirmedAnnualLossUsd?.max != null
        ? {
            min: board.founderConfirmedAnnualLossUsd.min,
            max: board.founderConfirmedAnnualLossUsd.max,
          }
        : undefined;
  const exit = evaluateExitGate({
    rollups: board.rollups,
    frictions: draft.universalFrictionPoints,
    interviewFloor: ctx.interviewFloor,
    targetAcvFloorUsd: ctx.targetAcvFloorUsd,
    extractedAnnualLossUsd: annualizedExtractedLoss(board),
    founderConfirmedAnnualLossUsd: founderLoss,
  });

  if (!exit.passed) {
    return NextResponse.json(
      { error: 'Exit gate not passed', criteria: exit.criteria },
      { status: 400 },
    );
  }

  const beachheads = board.funnelByExperiment
    .filter((f) => f.decision === 'scale_lock' || f.decision === 'lock')
    .map((f) => {
      const segs = board.interviews.filter(
        (i) => i.experimentId === f.experimentId && i.momTestPass,
      );
      const strong = segs.filter((i) => i.evidence?.icpFit === 'strong');
      return {
        segmentId: segs[0]?.segmentId || f.experimentId,
        name: segs[0]?.segmentId || f.experimentId,
        painConfirmationPercent:
          segs.length === 0 ? 0 : Math.round((strong.length / segs.length) * 1000) / 10,
        quantifiedStatusQuoLoss:
          segs
            .map((s) => s.evidence?.hardCostNotes)
            .filter(Boolean)
            .slice(0, 1)[0] || 'See interview evidence',
        pilotOptInCount: segs.filter((s) => s.pilotOptIn).length,
      };
    });

  const master = {
    status: 'COMPLETED & LOCKED' as const,
    schemaVersion: '4.1.0' as const,
    icpRef: ICP_ARTIFACT_KEY,
    playbookRef: PLAYBOOK_ARTIFACT_KEY,
    boardRef: BOARD_ARTIFACT_KEY,
    stageGateVerdict: {
      passed: true as const,
      criteria: exit.criteria,
      qualityGatedInterviews: board.rollups.passedMomTestCount,
      outOfNetworkRatioPercent: board.rollups.outOfNetworkRatioPercent,
      unpromptedPainConfirmationPercent: board.rollups.strongPainPercentAmongPassed,
      universalFrictionPointsCount: draft.universalFrictionPoints.length,
      workflowArtifactsSecured: board.rollups.artifactsSecuredCount,
    },
    validatedIcpBeachheads: beachheads.length
      ? beachheads
      : [
          {
            segmentId: 'ICP-01',
            name: 'Primary beachhead',
            painConfirmationPercent: board.rollups.strongPainPercentAmongPassed,
            quantifiedStatusQuoLoss: 'See interview evidence',
            pilotOptInCount: board.rollups.pilotOptInCount,
          },
        ],
    jtbdStatusQuoSynthesis: {
      primaryAlternatives: draft.primaryAlternatives,
      universalFrictionPoints: draft.universalFrictionPoints,
      fourForces: draft.fourForces,
      criticalAdoptionAnxiety: draft.criticalAdoptionAnxiety,
    },
    phase5Handoff: {
      unlockedPhase: 'PHASE_5_PROBLEM_SOLUTION_HYPOTHESIS_AND_LEAN_CANVAS' as const,
      lockIdeTabRemainsActive: true as const,
      designPartnerWarmPoolSize: board.rollups.pilotOptInCount,
      mandatorySolutionGuardrails: [
        'Include source-document traceability for extracted fields',
        'Export into buyer status-quo schemas where possible',
      ],
    },
    phase5Gateway: {
      status: 'UNLOCKED' as const,
      nextPhase: 'hypothesis' as const,
    },
    executiveMemoMarkdown: `PHASE 4 PASSED. ${board.rollups.passedMomTestCount} quality-gated interviews; ${draft.universalFrictionPoints.length} frictions locked.`,
    lockedAt: new Date().toISOString(),
  };

  const parsed = phase4MasterSchema.safeParse(master);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid Phase 4 master', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  await upsertDraftArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: VALIDATION_STAGE_ID,
    artifactKey: PHASE4_MASTER_ARTIFACT_KEY,
    payload: { draft, locked: parsed.data },
  });

  const artifact = await lockArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: VALIDATION_STAGE_ID,
    artifactKey: PHASE4_MASTER_ARTIFACT_KEY,
    payload: { draft, locked: parsed.data },
  });

  await setStageProgressStatus({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'validation',
    status: 'complete',
    currentStep: 'synthesis',
    currentScreen: 'report',
  });
  await setStageProgressStatus({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'hypothesis',
    status: 'active',
    currentStep: null,
    currentScreen: 'explainer',
  });

  await updateValidationCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'synthesis',
    currentScreen: 'report',
  });

  return NextResponse.json({ artifact, locked: parsed.data });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Phase 4 lock failed';
    const poolBusy = /connection pool|Timed out fetching a new connection/i.test(message);
    return NextResponse.json(
      {
        error: poolBusy
          ? 'Database is busy (connection pool). Wait a second and retry locking Phase 4.'
          : message,
      },
      { status: 503 },
    );
  }
}
