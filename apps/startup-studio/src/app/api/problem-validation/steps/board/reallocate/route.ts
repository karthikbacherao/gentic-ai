import { NextRequest, NextResponse } from 'next/server';
import { getLatestArtifact, updateLockedArtifactPayload, upsertDraftArtifact } from '@/lib/founder-fit/artifacts/store';
import {
  BOARD_ARTIFACT_KEY,
  EXPERIMENT_IDS,
  VALIDATION_STAGE_ID,
} from '@/lib/problem-validation/artifacts/keys';
import {
  emptyBoardDraft,
  type BoardDraft,
} from '@/lib/problem-validation/artifacts/board-schema';
import { reallocateQuotaAfterKill } from '@/lib/problem-validation/board/reallocate-quota';
import { computeBoardRollups } from '@/lib/problem-validation/board/rollups';
import {
  prereqJson,
  requireBoardMutable,
} from '@/lib/problem-validation/prerequisites';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  const gate = await requireBoardMutable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const experimentId =
    typeof body === 'object' && body && 'experimentId' in body
      ? String((body as { experimentId: unknown }).experimentId || '')
      : '';
  if (!(EXPERIMENT_IDS as readonly string[]).includes(experimentId)) {
    return NextResponse.json({ error: 'Valid experimentId required' }, { status: 400 });
  }

  const existing = await getLatestArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    artifactKey: BOARD_ARTIFACT_KEY,
  });
  if (!existing) {
    return NextResponse.json({ error: 'Board draft not found' }, { status: 404 });
  }

  const payload = existing.payload as { draft?: BoardDraft } | BoardDraft;
  const draft =
    payload && typeof payload === 'object' && 'draft' in payload && payload.draft
      ? { ...emptyBoardDraft(), ...payload.draft }
      : { ...emptyBoardDraft(), ...(payload as BoardDraft) };

  const funnelByExperiment = reallocateQuotaAfterKill(
    draft.funnelByExperiment,
    experimentId as (typeof EXPERIMENT_IDS)[number],
  );
  const nextDraft: BoardDraft = {
    ...draft,
    funnelByExperiment,
    rollups: computeBoardRollups({
      interviews: draft.interviews,
      funnelByExperiment,
    }),
    status: existing.status === 'locked' ? 'COMPLETED & LOCKED' : draft.status,
  };

  if (existing.status === 'locked') {
    await updateLockedArtifactPayload({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: BOARD_ARTIFACT_KEY,
      payload: { draft: nextDraft, locked: nextDraft },
    });
  } else {
    await upsertDraftArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      stageId: VALIDATION_STAGE_ID,
      artifactKey: BOARD_ARTIFACT_KEY,
      payload: { draft: nextDraft },
    });
  }

  return NextResponse.json({ draft: nextDraft });
}
