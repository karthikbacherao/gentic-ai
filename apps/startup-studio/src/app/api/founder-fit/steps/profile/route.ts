import { NextRequest, NextResponse } from 'next/server';
import { upsertDraftArtifact, lockArtifact, getLatestArtifact } from '@/lib/founder-fit/artifacts/store';
import {
  STAGE1_ARTIFACT_KEY,
  stage1ProfileCompleteSchema,
  stage1ProfileDraftSchema,
} from '@/lib/founder-fit/artifacts/stage1-schema';
import {
  prereqJson,
  requireProfileWritable,
  requireSessionUser,
} from '@/lib/founder-fit/prerequisites';
import { updateFounderFitCursor } from '@/lib/founder-fit/progress';
import { buildStage1LockedPayload, projectStage1Facts } from '@/lib/founder-fit/stage1-project';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function PUT(request: NextRequest) {
  const gate = await requireProfileWritable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = stage1ProfileDraftSchema.safeParse(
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
    artifactKey: STAGE1_ARTIFACT_KEY,
    payload: parsed.data,
  });

  await projectStage1Facts({
    tenantId: user.tenantId,
    userId: user.userId,
    draft: parsed.data,
    status: 'draft',
    sourceVersion: artifact.version,
  });

  await updateFounderFitCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'profile',
    currentScreen: screen,
  });

  return NextResponse.json({ artifact, draft: parsed.data });
}

export async function POST(request: NextRequest) {
  const session = await requireSessionUser();
  if (!session.ok) return prereqJson(session.failure);
  const user = session.user;

  const existing = await getLatestArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    artifactKey: STAGE1_ARTIFACT_KEY,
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
  const parsed = stage1ProfileCompleteSchema.safeParse(draftInput);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Profile incomplete', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const lockedPayload = buildStage1LockedPayload(parsed.data);
  const artifact = await lockArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'founder_fit',
    artifactKey: STAGE1_ARTIFACT_KEY,
    payload: { draft: parsed.data, locked: lockedPayload },
  });

  await projectStage1Facts({
    tenantId: user.tenantId,
    userId: user.userId,
    draft: parsed.data,
    status: 'committed',
    sourceVersion: artifact.version,
  });

  await updateFounderFitCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'mindset',
    currentScreen: 'explainer',
  });

  return NextResponse.json({ artifact, locked: true, payload: lockedPayload });
}
