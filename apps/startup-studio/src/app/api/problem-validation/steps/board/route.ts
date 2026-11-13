import { NextRequest, NextResponse } from 'next/server';
import {
  getLatestArtifact,
  lockArtifact,
  updateLockedArtifactPayload,
  upsertDraftArtifact,
} from '@/lib/founder-fit/artifacts/store';
import { updateValidationCursor } from '@/lib/founder-fit/progress';
import {
  BOARD_ARTIFACT_KEY,
  PLAYBOOK_ARTIFACT_KEY,
  VALIDATION_STAGE_ID,
} from '@/lib/problem-validation/artifacts/keys';
import {
  emptyBoardDraft,
  stage43ValidationBoardSchema,
  type BoardDraft,
} from '@/lib/problem-validation/artifacts/board-schema';
import type { Stage42PlaybookArtifact } from '@/lib/problem-validation/artifacts/playbook-schema';
import { initBoardFromPlaybook } from '@/lib/problem-validation/board/init-from-playbook';
import { computeBoardRollups } from '@/lib/problem-validation/board/rollups';
import {
  prereqJson,
  requireBoardMutable,
  requireValidationUnlocked,
} from '@/lib/problem-validation/prerequisites';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function lockedPlaybook(
  artifact: Awaited<ReturnType<typeof getLatestArtifact>>,
): Stage42PlaybookArtifact | null {
  if (!artifact || artifact.status !== 'locked') return null;
  const payload = artifact.payload as { locked?: Stage42PlaybookArtifact } | Stage42PlaybookArtifact;
  if (payload && typeof payload === 'object' && 'locked' in payload && payload.locked) {
    return payload.locked;
  }
  if (payload && typeof payload === 'object' && 'experiments' in payload) {
    return payload as Stage42PlaybookArtifact;
  }
  return null;
}

function withRollups(draft: BoardDraft): BoardDraft {
  return {
    ...draft,
    rollups: computeBoardRollups({
      interviews: draft.interviews || [],
      funnelByExperiment: draft.funnelByExperiment,
    }),
  };
}

/** Init board draft from locked playbook if missing */
export async function GET() {
  const gate = await requireValidationUnlocked();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const existing = await getLatestArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    artifactKey: BOARD_ARTIFACT_KEY,
  });

  if (existing) {
    const payload = existing.payload as { draft?: BoardDraft } | BoardDraft;
    const draft =
      payload && typeof payload === 'object' && 'draft' in payload && payload.draft
        ? { ...emptyBoardDraft(), ...payload.draft }
        : { ...emptyBoardDraft(), ...(payload as BoardDraft) };
    return NextResponse.json({
      draft: withRollups(draft),
      locked: existing.status === 'locked',
    });
  }

  const playbookArt = await getLatestArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    artifactKey: PLAYBOOK_ARTIFACT_KEY,
  });
  const playbook = lockedPlaybook(playbookArt);
  if (!playbook) {
    return NextResponse.json({ error: 'Discovery playbook must be locked first' }, { status: 403 });
  }

  const draft = withRollups(initBoardFromPlaybook(playbook));
  await upsertDraftArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: VALIDATION_STAGE_ID,
    artifactKey: BOARD_ARTIFACT_KEY,
    payload: { draft },
  });
  await updateValidationCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'board',
    currentScreen: 'form',
  });

  return NextResponse.json({ draft, locked: false });
}

export async function PUT(request: NextRequest) {
  const gate = await requireBoardMutable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const raw =
    typeof body === 'object' && body && 'draft' in body
      ? (body as { draft: unknown }).draft
      : body;
  const parsed = stage43ValidationBoardSchema.safeParse({
    ...emptyBoardDraft(),
    ...(raw as object),
    status: (raw as { status?: string })?.status === 'COMPLETED & LOCKED'
      ? 'COMPLETED & LOCKED'
      : 'draft',
  });
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid board draft', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const existing = await getLatestArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    artifactKey: BOARD_ARTIFACT_KEY,
  });
  const wasLocked = existing?.status === 'locked';
  const draft = withRollups({
    ...parsed.data,
    status: wasLocked ? 'COMPLETED & LOCKED' : 'draft',
  });

  const payload = { draft, locked: wasLocked ? draft : undefined };
  const artifact = wasLocked
    ? await updateLockedArtifactPayload({
        tenantId: user.tenantId,
        userId: user.userId,
        artifactKey: BOARD_ARTIFACT_KEY,
        payload: { draft, locked: draft },
      })
    : await upsertDraftArtifact({
        tenantId: user.tenantId,
        userId: user.userId,
        stageId: VALIDATION_STAGE_ID,
        artifactKey: BOARD_ARTIFACT_KEY,
        payload,
      });

  await updateValidationCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'board',
    currentScreen: 'form',
  });

  return NextResponse.json({ artifact, draft });
}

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

  const raw =
    typeof body === 'object' && body && 'draft' in body
      ? (body as { draft: unknown }).draft
      : body;
  const parsed = stage43ValidationBoardSchema.safeParse({
    ...emptyBoardDraft(),
    ...(raw as object),
    status: 'COMPLETED & LOCKED',
  });
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid board draft', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const draft = withRollups({ ...parsed.data, status: 'COMPLETED & LOCKED' });
  if ((draft.rollups?.passedMomTestCount ?? 0) < 1) {
    return NextResponse.json(
      { error: 'Lock requires at least one Mom Test–passed interview' },
      { status: 400 },
    );
  }

  await upsertDraftArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: VALIDATION_STAGE_ID,
    artifactKey: BOARD_ARTIFACT_KEY,
    payload: { draft, locked: draft },
  });

  const artifact = await lockArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: VALIDATION_STAGE_ID,
    artifactKey: BOARD_ARTIFACT_KEY,
    payload: { draft, locked: draft },
  });

  await updateValidationCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'board',
    currentScreen: 'form',
  });

  return NextResponse.json({ artifact, locked: draft });
}
