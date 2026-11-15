import { NextRequest, NextResponse } from 'next/server';
import { getLatestArtifact, lockArtifact, upsertDraftArtifact } from '@/lib/founder-fit/artifacts/store';
import { updatePretotypingCursor } from '@/lib/founder-fit/progress';
import { upsertFact } from '@/lib/workspace-memory/facts';
import {
  emptyStage61Draft,
  formatAToFormatB,
  stage61DraftSchema,
  validateStage61ForLock,
  type Stage61Draft,
} from '@/lib/pretotyping/artifacts/icp-schemas';
import { STAGE61_ARTIFACT_KEY } from '@/lib/pretotyping/artifacts/keys';
import { loadPhase15Ingest } from '@/lib/pretotyping/ingest/phase5-ingest';
import {
  prereqJson,
  requireStage61Writable,
} from '@/lib/pretotyping/prerequisites';
import { resolvePretotypingProvider } from '@/lib/pretotyping/provider/resolve-provider';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function unwrapDraft(
  artifact: Awaited<ReturnType<typeof getLatestArtifact>>,
): Stage61Draft {
  if (!artifact) return emptyStage61Draft();
  const payload = artifact.payload as { draft?: Stage61Draft; locked?: Stage61Draft };
  if (payload?.locked) return { ...emptyStage61Draft(), ...payload.locked };
  if (payload?.draft) return { ...emptyStage61Draft(), ...payload.draft };
  return { ...emptyStage61Draft(), ...(payload as Stage61Draft) };
}

/** Generate Format A (or hypotheses when ?mode=hypotheses). */
export async function GET(request: NextRequest) {
  const gate = await requireStage61Writable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const ingest = await loadPhase15Ingest(user.tenantId, user.userId);
  if (!ingest.phase5Locked) {
    return NextResponse.json({ error: 'Phase 5 must be locked' }, { status: 403 });
  }

  const mode = request.nextUrl.searchParams.get('mode') || 'matrix';
  const existing = unwrapDraft(
    await getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: STAGE61_ARTIFACT_KEY,
    }),
  );
  const provider = resolvePretotypingProvider();

  let draft: Stage61Draft = { ...existing };

  if (mode === 'hypotheses') {
    const selected = existing.formatA.filter((r) => r.status === 'SELECTED_FINAL');
    // Prefer an already-built Format B (client may have synced selection locally);
    // otherwise derive from SELECTED_FINAL rows.
    const formatB =
      existing.formatB.length >= 2 && existing.formatB.length <= 3
        ? existing.formatB
        : selected.map(formatAToFormatB);
    if (formatB.length < 2 || formatB.length > 3) {
      return NextResponse.json(
        { error: 'Select 2–3 Final ICPs before generating hypotheses' },
        { status: 400 },
      );
    }
    const result = await provider.generateHypotheses({ ingest, finalists: formatB });
    draft = {
      ...existing,
      formatB,
      hypotheses: result.data,
      processStep: 'hypotheses',
    };
  } else {
    const result = await provider.generateFormatA({ ingest });
    draft = {
      ...emptyStage61Draft(),
      formatA: result.data,
      processStep: 'matrix',
    };
  }

  await upsertDraftArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'pretotyping',
    artifactKey: STAGE61_ARTIFACT_KEY,
    payload: { draft },
  });

  await updatePretotypingCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'icp_refinement',
    currentScreen: 'process',
  });

  return NextResponse.json({ draft, provider: 'stub' });
}

export async function PUT(request: NextRequest) {
  const gate = await requireStage61Writable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const body = (await request.json().catch(() => ({}))) as { draft?: unknown };
  const parsed = stage61DraftSchema.safeParse(body.draft ?? body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid Stage 6.1 draft', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  await upsertDraftArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'pretotyping',
    artifactKey: STAGE61_ARTIFACT_KEY,
    payload: { draft: parsed.data },
  });

  await updatePretotypingCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'icp_refinement',
    currentScreen: 'process',
  });

  return NextResponse.json({ draft: parsed.data });
}

export async function POST(request: NextRequest) {
  const gate = await requireStage61Writable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const body = (await request.json().catch(() => ({}))) as { draft?: unknown };
  const existing = unwrapDraft(
    await getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: STAGE61_ARTIFACT_KEY,
    }),
  );
  const parsed = stage61DraftSchema.safeParse(body.draft ?? existing);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid Stage 6.1 draft', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const draft = parsed.data;
  const finals = draft.formatA.filter((r) => r.status === 'SELECTED_FINAL');
  const formatB =
    draft.formatB.length === finals.length ? draft.formatB : finals.map(formatAToFormatB);
  const toLock: Stage61Draft = { ...draft, formatB, processStep: 'hypotheses' };

  const err = validateStage61ForLock(toLock);
  if (err) return NextResponse.json({ error: err }, { status: 400 });

  const lockedAt = new Date().toISOString();
  await lockArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'pretotyping',
    artifactKey: STAGE61_ARTIFACT_KEY,
    payload: { locked: { ...toLock, lockedAt }, draft: toLock },
  });

  await upsertFact({
    tenantId: user.tenantId,
    userId: user.userId,
    factKey: 'pretotyping.icp.final_ids',
    namespace: 'pretotyping',
    value: formatB.map((r) => r.icpId),
    status: 'committed',
    sourceArtifactKey: STAGE61_ARTIFACT_KEY,
  });
  await upsertFact({
    tenantId: user.tenantId,
    userId: user.userId,
    factKey: 'pretotyping.hypothesis.ids',
    namespace: 'pretotyping',
    value: toLock.hypotheses.map((h) => h.hypothesisId),
    status: 'committed',
    sourceArtifactKey: STAGE61_ARTIFACT_KEY,
  });
  await upsertFact({
    tenantId: user.tenantId,
    userId: user.userId,
    factKey: 'pretotyping.k',
    namespace: 'pretotyping',
    value: formatB.length,
    status: 'committed',
    sourceArtifactKey: STAGE61_ARTIFACT_KEY,
  });

  await updatePretotypingCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'icp_refinement',
    currentScreen: 'report',
  });

  return NextResponse.json({ locked: true, draft: toLock });
}
