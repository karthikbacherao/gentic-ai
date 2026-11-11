import { NextRequest, NextResponse } from 'next/server';
import { getLatestArtifact, lockArtifact, upsertDraftArtifact } from '@/lib/founder-fit/artifacts/store';
import { updateIdeationCursor } from '@/lib/founder-fit/progress';
import {
  assertFreeformCap,
  BACKLOG_ARTIFACT_KEY,
  backlogDraftSchema,
  backlogLockedSchema,
  defaultResearchConfig,
} from '@/lib/ideation/artifacts/backlog-schema';
import { IDEATION_STAGE_ID } from '@/lib/ideation/artifacts/keys';
import { projectBacklogFacts } from '@/lib/ideation/project';
import {
  prereqJson,
  requireDiscoveryWritable,
  requireIdeationUnlocked,
} from '@/lib/ideation/prerequisites';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function PUT(request: NextRequest) {
  const gate = await requireDiscoveryWritable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = backlogDraftSchema.safeParse(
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

  const freeformError = assertFreeformCap(parsed.data.ideas);
  if (freeformError) {
    return NextResponse.json({ error: freeformError }, { status: 400 });
  }

  const draft = {
    ...parsed.data,
    researchConfig: parsed.data.researchConfig || defaultResearchConfig(),
  };

  const screen =
    typeof body === 'object' &&
    body &&
    'screen' in body &&
    typeof (body as { screen?: unknown }).screen === 'string'
      ? (body as { screen: string }).screen
      : 'tasks';

  const artifact = await upsertDraftArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: IDEATION_STAGE_ID,
    artifactKey: BACKLOG_ARTIFACT_KEY,
    payload: draft,
  });

  await updateIdeationCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'discovery',
    currentScreen: screen,
  });

  return NextResponse.json({ artifact, draft });
}

export async function POST(request: NextRequest) {
  const session = await requireIdeationUnlocked();
  if (!session.ok) return prereqJson(session.failure);
  const user = session.user;

  const existing = await getLatestArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    artifactKey: BACKLOG_ARTIFACT_KEY,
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
  const draftParsed = backlogDraftSchema.safeParse(draftInput);
  if (!draftParsed.success) {
    return NextResponse.json(
      { error: 'Invalid backlog draft', details: draftParsed.error.flatten() },
      { status: 400 },
    );
  }

  const lockedParsed = backlogLockedSchema.safeParse({
    ideas: draftParsed.data.ideas,
    scrapedReviewCount: draftParsed.data.scrapedReviewCount,
    fieldAuditCount: draftParsed.data.fieldAuditCount,
    researchJobIds: draftParsed.data.researchJobIds,
  });
  if (!lockedParsed.success) {
    return NextResponse.json(
      { error: 'Add at least one backlog idea before locking', details: lockedParsed.error.flatten() },
      { status: 400 },
    );
  }

  const freeformError = assertFreeformCap(lockedParsed.data.ideas);
  if (freeformError) {
    return NextResponse.json({ error: freeformError }, { status: 400 });
  }

  const artifact = await lockArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: IDEATION_STAGE_ID,
    artifactKey: BACKLOG_ARTIFACT_KEY,
    payload: { draft: draftParsed.data, locked: lockedParsed.data },
  });

  await projectBacklogFacts({
    tenantId: user.tenantId,
    userId: user.userId,
    locked: lockedParsed.data,
    status: 'committed',
    sourceVersion: artifact.version,
  });

  await updateIdeationCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'triage',
    currentScreen: 'explainer',
  });

  return NextResponse.json({ artifact, locked: true, payload: lockedParsed.data });
}
