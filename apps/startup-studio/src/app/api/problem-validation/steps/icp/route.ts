import { NextRequest, NextResponse } from 'next/server';
import { getLatestArtifact, lockArtifact, upsertDraftArtifact } from '@/lib/founder-fit/artifacts/store';
import { updateValidationCursor } from '@/lib/founder-fit/progress';
import { VALIDATION_STAGE_ID, ICP_ARTIFACT_KEY } from '@/lib/problem-validation/artifacts/keys';
import {
  emptyIcpDraft,
  icpDraftSchema,
} from '@/lib/problem-validation/artifacts/icp-schema';
import {
  defaultQuotasForTop5,
  generateStubIcpCandidates,
  generateStubIcpHypotheses,
} from '@/lib/problem-validation/icp/generate-candidates';
import { buildLockedIcpArtifact } from '@/lib/problem-validation/icp/lock-from-draft';
import { loadValidationIngest } from '@/lib/problem-validation/ingest/phase1-2-3-ingest';
import {
  prereqJson,
  requireIcpWritable,
  requireValidationUnlocked,
} from '@/lib/problem-validation/prerequisites';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function PUT(request: NextRequest) {
  const gate = await requireIcpWritable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = icpDraftSchema.safeParse(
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
    stageId: VALIDATION_STAGE_ID,
    artifactKey: ICP_ARTIFACT_KEY,
    payload: { draft: parsed.data },
  });

  await updateValidationCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'icp',
    currentScreen: screen,
  });

  return NextResponse.json({ artifact, draft: parsed.data });
}

/** Generate stub ICP personas (`?step=personas`) or hypotheses for Top 5 (`?step=hypotheses`). */
export async function GET(request: NextRequest) {
  const gate = await requireValidationUnlocked();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const existing = await getLatestArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    artifactKey: ICP_ARTIFACT_KEY,
  });
  if (existing?.status === 'locked') {
    return NextResponse.json({ locked: true, artifact: existing });
  }

  const stepParam = request.nextUrl.searchParams.get('step') || 'personas';
  const ctx = await loadValidationIngest(user.tenantId, user.userId);

  if (stepParam === 'hypotheses') {
    const current =
      existing?.payload &&
      typeof existing.payload === 'object' &&
      'draft' in existing.payload
        ? icpDraftSchema.safeParse((existing.payload as { draft: unknown }).draft)
        : null;
    if (!current?.success || !current.data.candidates.length) {
      return NextResponse.json(
        { error: 'Generate and rank ICP personas before creating hypotheses' },
        { status: 400 },
      );
    }
    const top5 = current.data.rankedSegmentIds.slice(0, 5);
    if (top5.length < 5) {
      return NextResponse.json({ error: 'Rank Top 5 ICP segments first' }, { status: 400 });
    }
    const hypothesesBySegmentId = generateStubIcpHypotheses(current.data.candidates, top5, ctx);
    const draft = {
      ...current.data,
      step: 'hypotheses' as const,
      hypothesesBySegmentId,
      reserveSegmentId: current.data.reserveSegmentId || current.data.rankedSegmentIds[5],
    };
    await upsertDraftArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      stageId: VALIDATION_STAGE_ID,
      artifactKey: ICP_ARTIFACT_KEY,
      payload: { draft },
    });
    await updateValidationCursor({
      tenantId: user.tenantId,
      userId: user.userId,
      currentStep: 'icp',
      currentScreen: 'form',
    });
    return NextResponse.json({ draft, interviewFloor: ctx.interviewFloor });
  }

  const candidates = generateStubIcpCandidates(ctx);
  const rankedSegmentIds = candidates.map((c) => c.segmentId);
  const quotas = defaultQuotasForTop5(ctx.interviewFloor);
  const quotasBySegmentId: Record<string, number> = {};
  rankedSegmentIds.slice(0, 5).forEach((id, i) => {
    quotasBySegmentId[id] = quotas[i];
  });

  const draft = {
    ...emptyIcpDraft(),
    step: 'personas' as const,
    candidates,
    rankedSegmentIds,
    quotasBySegmentId,
    reserveSegmentId: rankedSegmentIds[5],
  };

  await upsertDraftArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: VALIDATION_STAGE_ID,
    artifactKey: ICP_ARTIFACT_KEY,
    payload: { draft },
  });

  await updateValidationCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'icp',
    currentScreen: 'form',
  });

  return NextResponse.json({ draft, interviewFloor: ctx.interviewFloor });
}

export async function POST(request: NextRequest) {
  const gate = await requireIcpWritable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const draftParsed = icpDraftSchema.safeParse(
    typeof body === 'object' && body && 'draft' in body
      ? (body as { draft: unknown }).draft
      : body,
  );
  if (!draftParsed.success) {
    return NextResponse.json(
      { error: 'Invalid ICP draft', details: draftParsed.error.flatten() },
      { status: 400 },
    );
  }

  const ctx = await loadValidationIngest(user.tenantId, user.userId);
  const built = buildLockedIcpArtifact({
    draft: draftParsed.data,
    interviewFloor: ctx.interviewFloor,
    mandateOutOfNetworkMinRatio: ctx.mandateOutOfNetworkMinRatio,
  });
  if (built.ok === false) {
    return NextResponse.json({ error: built.error }, { status: 400 });
  }

  await upsertDraftArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: VALIDATION_STAGE_ID,
    artifactKey: ICP_ARTIFACT_KEY,
    payload: { draft: draftParsed.data, locked: built.artifact },
  });

  const artifact = await lockArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: VALIDATION_STAGE_ID,
    artifactKey: ICP_ARTIFACT_KEY,
    payload: { draft: draftParsed.data, locked: built.artifact },
  });

  await updateValidationCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'icp',
    currentScreen: 'form',
  });

  return NextResponse.json({ artifact, locked: built.artifact });
}
