import { NextRequest, NextResponse } from 'next/server';
import { getLatestArtifact, lockArtifact, upsertDraftArtifact } from '@/lib/founder-fit/artifacts/store';
import { updateIdeationCursor } from '@/lib/founder-fit/progress';
import { BACKLOG_ARTIFACT_KEY } from '@/lib/ideation/artifacts/backlog-schema';
import { BOUNDARY_ARTIFACT_KEY } from '@/lib/ideation/artifacts/boundary-schema';
import { IDEATION_STAGE_ID, SHORTLIST_MAX, SHORTLIST_MIN } from '@/lib/ideation/artifacts/keys';
import {
  TRIAGE_ARTIFACT_KEY,
  triageDraftSchema,
  triageLockedSchema,
} from '@/lib/ideation/artifacts/triage-schema';
import { projectTriageFacts } from '@/lib/ideation/project';
import {
  prereqJson,
  requireIdeationUnlocked,
  requireTriageWritable,
} from '@/lib/ideation/prerequisites';
import { scoreBacklogForTriage } from '@/lib/ideation/scoring/triage';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function PUT(request: NextRequest) {
  const gate = await requireTriageWritable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const action =
    typeof body === 'object' && body && 'action' in body
      ? String((body as { action?: unknown }).action)
      : 'save';

  if (action === 'score') {
    const backlog = await getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: BACKLOG_ARTIFACT_KEY,
    });
    const boundary = await getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: BOUNDARY_ARTIFACT_KEY,
    });
    const backlogPayload = backlog?.payload as {
      locked?: { ideas?: unknown[] };
      draft?: { ideas?: unknown[] };
      ideas?: unknown[];
    } | null;
    const ideas =
      backlogPayload?.locked?.ideas ||
      backlogPayload?.draft?.ideas ||
      backlogPayload?.ideas ||
      [];
    const boundaryPayload = boundary?.payload as {
      locked?: { opportunityGridSpec?: { acvFloorUsd?: number; targetVertical?: string } };
    } | null;
    const grid = boundaryPayload?.locked?.opportunityGridSpec;
    const ranked = scoreBacklogForTriage({
      ideas: ideas as never,
      acvFloorUsd: grid?.acvFloorUsd || 10_000,
      domainKeywords: grid?.targetVertical ? [grid.targetVertical] : [],
    });
    const draft = { ranked, shortlistedIdeaIds: [] as string[] };
    const artifact = await upsertDraftArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      stageId: IDEATION_STAGE_ID,
      artifactKey: TRIAGE_ARTIFACT_KEY,
      payload: draft,
    });
    await updateIdeationCursor({
      tenantId: user.tenantId,
      userId: user.userId,
      currentStep: 'triage',
      currentScreen: 'diagnosis',
    });
    return NextResponse.json({ artifact, draft });
  }

  const parsed = triageDraftSchema.safeParse(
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
    artifactKey: TRIAGE_ARTIFACT_KEY,
    payload: parsed.data,
  });

  await updateIdeationCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'triage',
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
    artifactKey: TRIAGE_ARTIFACT_KEY,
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
  const draftParsed = triageDraftSchema.safeParse(draftInput);
  if (!draftParsed.success) {
    return NextResponse.json(
      { error: 'Invalid triage draft', details: draftParsed.error.flatten() },
      { status: 400 },
    );
  }

  const shortlist = draftParsed.data.shortlistedIdeaIds;
  if (shortlist.length < SHORTLIST_MIN || shortlist.length > SHORTLIST_MAX) {
    return NextResponse.json(
      { error: `Shortlist must contain ${SHORTLIST_MIN}–${SHORTLIST_MAX} ideas` },
      { status: 400 },
    );
  }

  const lockedParsed = triageLockedSchema.safeParse({
    ranked: draftParsed.data.ranked,
    shortlistedIdeaIds: shortlist,
    totalEvaluated: draftParsed.data.ranked.length,
    disqualifiedCount: draftParsed.data.ranked.filter((r) => r.status === 'disqualified').length,
  });
  if (!lockedParsed.success) {
    return NextResponse.json(
      { error: 'Triage incomplete', details: lockedParsed.error.flatten() },
      { status: 400 },
    );
  }

  const artifact = await lockArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: IDEATION_STAGE_ID,
    artifactKey: TRIAGE_ARTIFACT_KEY,
    payload: { draft: draftParsed.data, locked: lockedParsed.data },
  });

  await projectTriageFacts({
    tenantId: user.tenantId,
    userId: user.userId,
    locked: lockedParsed.data,
    status: 'committed',
    sourceVersion: artifact.version,
  });

  await updateIdeationCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'hypotheses',
    currentScreen: 'explainer',
  });

  return NextResponse.json({ artifact, locked: true, payload: lockedParsed.data });
}
