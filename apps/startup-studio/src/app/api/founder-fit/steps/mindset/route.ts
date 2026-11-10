import { NextRequest, NextResponse } from 'next/server';
import {
  getLatestArtifact,
  lockArtifact,
  upsertDraftArtifact,
} from '@/lib/founder-fit/artifacts/store';
import {
  STAGE2_ARTIFACT_KEY,
  stage2MindsetCompleteSchema,
  stage2MindsetDraftSchema,
} from '@/lib/founder-fit/artifacts/stage2-schema';
import {
  assertArtifactsLocked,
  prereqJson,
  requireMindsetWritable,
  requireSessionUser,
} from '@/lib/founder-fit/prerequisites';
import { STAGE1_ARTIFACT_KEY } from '@/lib/founder-fit/artifacts/stage1-schema';
import { updateFounderFitCursor } from '@/lib/founder-fit/progress';
import { scoreArchetype } from '@/lib/founder-fit/scoring/archetype';
import { buildStage2LockedPayload, projectStage2Facts } from '@/lib/founder-fit/stage2-project';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function PUT(request: NextRequest) {
  const gate = await requireMindsetWritable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = stage2MindsetDraftSchema.safeParse(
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
    artifactKey: STAGE2_ARTIFACT_KEY,
    payload: parsed.data,
  });

  await updateFounderFitCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'mindset',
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
    artifactKeys: [STAGE1_ARTIFACT_KEY],
    missingMessage: 'Stage 1 must be locked first',
  });
  if (prior) return prereqJson(prior);

  const existing = await getLatestArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    artifactKey: STAGE2_ARTIFACT_KEY,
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
  const parsed = stage2MindsetCompleteSchema.safeParse(draftInput);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Mindset incomplete', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const score = scoreArchetype(parsed.data);
  const lockedPayload = buildStage2LockedPayload(parsed.data, score);
  const artifact = await lockArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'founder_fit',
    artifactKey: STAGE2_ARTIFACT_KEY,
    payload: { draft: parsed.data, locked: lockedPayload, score },
  });

  await projectStage2Facts({
    tenantId: user.tenantId,
    userId: user.userId,
    score,
    status: 'committed',
    sourceVersion: artifact.version,
  });

  await updateFounderFitCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'capability',
    currentScreen: 'explainer',
  });

  return NextResponse.json({ artifact, locked: true, score, payload: lockedPayload });
}
