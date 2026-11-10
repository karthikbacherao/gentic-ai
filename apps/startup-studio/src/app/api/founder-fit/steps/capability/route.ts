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
import { STAGE2_ARTIFACT_KEY } from '@/lib/founder-fit/artifacts/stage2-schema';
import {
  STAGE3_ARTIFACT_KEY,
  stage3CapabilityCompleteSchema,
  stage3CapabilityDraftSchema,
} from '@/lib/founder-fit/artifacts/stage3-schema';
import {
  assertArtifactsLocked,
  prereqJson,
  requireCapabilityWritable,
  requireSessionUser,
} from '@/lib/founder-fit/prerequisites';
import { updateFounderFitCursor } from '@/lib/founder-fit/progress';
import { scoreCompetencies } from '@/lib/founder-fit/scoring/competency';
import { buildStage3LockedPayload, projectStage3Facts } from '@/lib/founder-fit/stage3-project';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function extractStage1Draft(payload: unknown): Stage1ProfileDraft {
  if (!payload || typeof payload !== 'object') return emptyStage1Draft();
  const record = payload as { draft?: unknown };
  const draftSource =
    record.draft && typeof record.draft === 'object' ? record.draft : payload;
  return { ...emptyStage1Draft(), ...(draftSource as Stage1ProfileDraft) };
}

export async function PUT(request: NextRequest) {
  const gate = await requireCapabilityWritable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = stage3CapabilityDraftSchema.safeParse(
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
    artifactKey: STAGE3_ARTIFACT_KEY,
    payload: parsed.data,
  });

  await updateFounderFitCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'capability',
    currentScreen: screen,
  });

  return NextResponse.json({ artifact, draft: parsed.data });
}

export async function POST(request: NextRequest) {
  const session = await requireSessionUser();
  if (!session.ok) return prereqJson(session.failure);
  const user = session.user;

  const prior = await assertArtifactsLocked({
    tenantId: user.tenantId,
    userId: user.userId,
    artifactKeys: [STAGE1_ARTIFACT_KEY, STAGE2_ARTIFACT_KEY],
    missingMessage: 'Stages 1 and 2 must be locked first',
  });
  if (prior) return prereqJson(prior);

  const existing = await getLatestArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    artifactKey: STAGE3_ARTIFACT_KEY,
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
  const parsed = stage3CapabilityCompleteSchema.safeParse(draftInput);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Capability incomplete', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const stage1Artifact = await getLatestArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    artifactKey: STAGE1_ARTIFACT_KEY,
  });
  const stage1 = extractStage1Draft(stage1Artifact?.payload);
  const score = scoreCompetencies({ draft: parsed.data, stage1 });
  const lockedPayload = buildStage3LockedPayload(parsed.data, score);

  const artifact = await lockArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'founder_fit',
    artifactKey: STAGE3_ARTIFACT_KEY,
    payload: { draft: parsed.data, locked: lockedPayload, score },
  });

  await projectStage3Facts({
    tenantId: user.tenantId,
    userId: user.userId,
    score,
    status: 'committed',
    sourceVersion: artifact.version,
  });

  await updateFounderFitCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'fmf',
    currentScreen: 'explainer',
  });

  return NextResponse.json({ artifact, locked: true, score, payload: lockedPayload });
}
