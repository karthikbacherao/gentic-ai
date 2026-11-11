import { NextRequest, NextResponse } from 'next/server';
import {
  getLatestArtifact,
  lockArtifact,
  upsertDraftArtifact,
} from '@/lib/founder-fit/artifacts/store';
import {
  STAGE1_ARTIFACT_KEY,
  emptyStage1Draft,
  type Stage1ProfileDraft,
} from '@/lib/founder-fit/artifacts/stage1-schema';
import {
  STAGE2_ARTIFACT_KEY,
  coerceStage2Draft,
  emptyStage2Draft,
  type Stage2MindsetComplete,
  type Stage2MindsetDraft,
} from '@/lib/founder-fit/artifacts/stage2-schema';
import {
  STAGE3_ARTIFACT_KEY,
  emptyStage3Draft,
  type Stage3CapabilityComplete,
  type Stage3CapabilityDraft,
} from '@/lib/founder-fit/artifacts/stage3-schema';
import {
  PHASE1_MASTER_ARTIFACT_KEY,
  STAGE4_ARTIFACT_KEY,
  stage4FmfCompleteSchema,
  stage4FmfDraftSchema,
} from '@/lib/founder-fit/artifacts/stage4-schema';
import {
  assertArtifactsLocked,
  prereqJson,
  requireFmfWritable,
  requireSessionUser,
} from '@/lib/founder-fit/prerequisites';
import {
  setStageProgressStatus,
  updateFounderFitCursor,
} from '@/lib/founder-fit/progress';
import { buildPhase1Master } from '@/lib/founder-fit/scoring/phase1-master';
import {
  buildPhase1LockedPayload,
  projectPhase1Facts,
} from '@/lib/founder-fit/stage4-project';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function extractDraft<T>(payload: unknown, empty: () => T): T {
  if (!payload || typeof payload !== 'object') return empty();
  const record = payload as { draft?: unknown };
  const draftSource =
    record.draft && typeof record.draft === 'object' ? record.draft : payload;
  return { ...empty(), ...(draftSource as T) };
}

export async function PUT(request: NextRequest) {
  const gate = await requireFmfWritable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = stage4FmfDraftSchema.safeParse(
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
      ? ((body as { screen: string }).screen as string)
      : 'form';

  const artifact = await upsertDraftArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'founder_fit',
    artifactKey: STAGE4_ARTIFACT_KEY,
    payload: parsed.data,
  });

  await updateFounderFitCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'fmf',
    currentScreen: screen,
  });

  return NextResponse.json({ artifact, draft: parsed.data });
}

/** Lock Phase 1 master artifact; unlock Ideation unless red-light. */
export async function POST(request: NextRequest) {
  const session = await requireSessionUser();
  if (!session.ok) return prereqJson(session.failure);
  const user = session.user;

  const prior = await assertArtifactsLocked({
    tenantId: user.tenantId,
    userId: user.userId,
    artifactKeys: [STAGE1_ARTIFACT_KEY, STAGE2_ARTIFACT_KEY, STAGE3_ARTIFACT_KEY],
    missingMessage: 'Stages 1–3 must be locked first',
  });
  if (prior) return prereqJson(prior);

  const existingMaster = await getLatestArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    artifactKey: PHASE1_MASTER_ARTIFACT_KEY,
  });
  if (existingMaster?.status === 'locked') {
    return NextResponse.json({ artifact: existingMaster, locked: true });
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
  const parsed = stage4FmfCompleteSchema.safeParse(draftInput);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'FMF incomplete', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const [a1, a2, a3] = await Promise.all([
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: STAGE1_ARTIFACT_KEY,
    }),
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: STAGE2_ARTIFACT_KEY,
    }),
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: STAGE3_ARTIFACT_KEY,
    }),
  ]);

  const stage1 = extractDraft<Stage1ProfileDraft>(a1?.payload, emptyStage1Draft);
  const stage2Draft = coerceStage2Draft(
    extractDraft<Stage2MindsetDraft>(a2?.payload, emptyStage2Draft),
  );
  const stage3 = extractDraft<Stage3CapabilityDraft>(
    a3?.payload,
    emptyStage3Draft,
  ) as Stage3CapabilityComplete;

  // Align selectedProbeIds to locked answers so regenerated probe sets cannot break Phase 1 lock.
  const lockedProbeIds =
    stage2Draft.probeAnswers?.length === 5
      ? stage2Draft.probeAnswers.map((row) => row.probeId)
      : stage2Draft.selectedProbeIds || [];
  const stage2 = {
    ...stage2Draft,
    selectedProbeIds: lockedProbeIds,
    probeAnswers: (stage2Draft.probeAnswers || []).filter((row) =>
      lockedProbeIds.includes(row.probeId),
    ),
  } as Stage2MindsetComplete;

  const master = buildPhase1Master({
    stage1,
    stage2,
    stage3,
    stage4: parsed.data,
  });

  await upsertDraftArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'founder_fit',
    artifactKey: STAGE4_ARTIFACT_KEY,
    payload: parsed.data,
  });

  const lockedPayload = buildPhase1LockedPayload({
    stage4: parsed.data,
    master,
    stageSummaries: {
      stage1: a1?.payload ?? null,
      stage2: a2?.payload ?? null,
      stage3: a3?.payload ?? null,
    },
  });

  const artifact = await lockArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'founder_fit',
    artifactKey: PHASE1_MASTER_ARTIFACT_KEY,
    payload: { draft: parsed.data, locked: lockedPayload, master },
  });

  await projectPhase1Facts({
    tenantId: user.tenantId,
    userId: user.userId,
    master,
    status: 'committed',
    sourceVersion: artifact.version,
  });

  await setStageProgressStatus({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'founder_fit',
    status: 'complete',
    currentStep: 'fmf',
    currentScreen: 'diagnosis',
  });

  if (master.unlockIdeation) {
    await setStageProgressStatus({
      tenantId: user.tenantId,
      userId: user.userId,
      stageId: 'ideation',
      status: 'active',
      currentStep: 'boundary',
      currentScreen: 'explainer',
    });
  }

  return NextResponse.json({
    artifact,
    locked: true,
    master,
    unlockIdeation: master.unlockIdeation,
    payload: lockedPayload,
  });
}
