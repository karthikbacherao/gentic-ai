import { NextRequest, NextResponse } from 'next/server';
import { ideationCopy } from '@/cms/ideation';
import { getLatestArtifact, lockArtifact, upsertDraftArtifact } from '@/lib/founder-fit/artifacts/store';
import { setStageProgressStatus, updateIdeationCursor } from '@/lib/founder-fit/progress';
import { BOUNDARY_ARTIFACT_KEY } from '@/lib/ideation/artifacts/boundary-schema';
import { FRAMEWORK_ARTIFACT_KEY } from '@/lib/ideation/artifacts/framework-schema';
import { IDEATION_STAGE_ID } from '@/lib/ideation/artifacts/keys';
import {
  hypothesesDraftSchema,
  hypothesisMatrixSchema,
  PHASE2_MASTER_ARTIFACT_KEY,
  phase2MasterSchema,
  type Phase2Master,
} from '@/lib/ideation/artifacts/phase2-master-schema';
import { TRIAGE_ARTIFACT_KEY } from '@/lib/ideation/artifacts/triage-schema';
import { loadPhase1Context } from '@/lib/ideation/load-phase1-context';
import { projectPhase2Facts } from '@/lib/ideation/project';
import {
  prereqJson,
  requireHypothesesWritable,
  requireIdeationUnlocked,
} from '@/lib/ideation/prerequisites';
import { resolveInterviewTargetCount } from '@/lib/ideation/scoring/interview-target';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function PUT(request: NextRequest) {
  const gate = await requireHypothesesWritable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = hypothesesDraftSchema.safeParse(
    typeof body === 'object' && body && 'draft' in body
      ? (body as { draft: unknown }).draft
      : body,
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid draft', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const screen =
    typeof body === 'object' &&
    body &&
    'screen' in body &&
    typeof (body as { screen?: unknown }).screen === 'string'
      ? (body as { screen: string }).screen
      : 'form';

  const artifact = await upsertDraftArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: IDEATION_STAGE_ID,
    artifactKey: PHASE2_MASTER_ARTIFACT_KEY,
    payload: parsed.data,
  });

  await updateIdeationCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'hypotheses',
    currentScreen: screen,
  });

  return NextResponse.json({ artifact, draft: parsed.data });
}

export async function POST(request: NextRequest) {
  const session = await requireIdeationUnlocked();
  if (!session.ok) return prereqJson(session.failure);
  const user = session.user;

  const existing = await getLatestArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    artifactKey: PHASE2_MASTER_ARTIFACT_KEY,
  });
  if (existing?.status === 'locked') {
    return NextResponse.json({ artifact: existing, locked: true });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const draftInput =
    typeof body === 'object' && body && 'draft' in body
      ? (body as { draft: unknown }).draft
      : body;
  const draftParsed = hypothesesDraftSchema.safeParse(draftInput);
  if (!draftParsed.success) {
    return NextResponse.json(
      { error: 'Invalid hypotheses draft', details: draftParsed.error.flatten() },
      { status: 400 },
    );
  }

  const matrices = draftParsed.data.matrices.map((matrix) =>
    hypothesisMatrixSchema.safeParse({
      ...matrix,
      phase3Ready: true,
    }),
  );
  if (matrices.some((m) => !m.success)) {
    return NextResponse.json(
      { error: 'Complete every matrix field before locking Phase 2' },
      { status: 400 },
    );
  }

  const [framework, boundary, triage] = await Promise.all([
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: FRAMEWORK_ARTIFACT_KEY,
    }),
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: BOUNDARY_ARTIFACT_KEY,
    }),
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: TRIAGE_ARTIFACT_KEY,
    }),
  ]);

  const frameworkLocked = (framework?.payload as { locked?: { selectedFramework?: string } })?.locked;
  const boundaryLocked = (boundary?.payload as {
    locked?: { opportunityGridSpec?: { targetVertical?: string; targetBuyerClass?: string } };
  })?.locked;
  const triageLocked = (triage?.payload as { locked?: { shortlistedIdeaIds?: string[] } })?.locked;

  if (!frameworkLocked?.selectedFramework || !boundaryLocked || !triageLocked) {
    return NextResponse.json({ error: 'Prior Ideation artifacts must be locked' }, { status: 403 });
  }

  const phase1 = await loadPhase1Context(user.tenantId, user.userId);
  const interviewTargetCount = resolveInterviewTargetCount({
    gate: phase1.gate,
    competencyGaps: phase1.competencyGaps,
  });

  const grid = boundaryLocked.opportunityGridSpec;
  const master: Phase2Master = {
    status: 'COMPLETED & LOCKED',
    selectedFramework: frameworkLocked.selectedFramework as Phase2Master['selectedFramework'],
    validatedSearchBoundary: `${grid?.targetVertical || ''} · ${grid?.targetBuyerClass || ''}`,
    finalProblemHypotheses: matrices.map((m) => m.data!),
    phase3Gateway: {
      status: 'UNLOCKED',
      nextPhase: 'market_research',
      interviewTargetCount,
      unlockedWorkspaceTools: [...ideationCopy.unlockedToolsPlaceholder],
    },
  };

  const parsedMaster = phase2MasterSchema.safeParse(master);
  if (!parsedMaster.success) {
    return NextResponse.json(
      { error: 'Phase 2 master invalid', details: parsedMaster.error.flatten() },
      { status: 400 },
    );
  }

  const artifact = await lockArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: IDEATION_STAGE_ID,
    artifactKey: PHASE2_MASTER_ARTIFACT_KEY,
    payload: { draft: draftParsed.data, locked: parsedMaster.data },
  });

  await projectPhase2Facts({
    tenantId: user.tenantId,
    userId: user.userId,
    locked: parsedMaster.data,
    status: 'committed',
    sourceVersion: artifact.version,
  });

  await setStageProgressStatus({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'ideation',
    status: 'complete',
    currentStep: 'hypotheses',
    currentScreen: 'report',
  });

  await setStageProgressStatus({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'market_research',
    status: 'active',
    currentStep: 'scope',
    currentScreen: 'explainer',
  });

  // Validation stays locked until Phase 3 Market Research locks.
  await setStageProgressStatus({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'validation',
    status: 'locked',
    currentStep: null,
    currentScreen: null,
  });

  return NextResponse.json({
    artifact,
    locked: true,
    payload: parsedMaster.data,
    unlockMarketResearch: true,
    unlockValidation: false,
  });
}
