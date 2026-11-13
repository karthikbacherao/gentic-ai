import { NextRequest, NextResponse } from 'next/server';
import { getLatestArtifact, updateLockedArtifactPayload, upsertDraftArtifact } from '@/lib/founder-fit/artifacts/store';
import { updateValidationCursor } from '@/lib/founder-fit/progress';
import {
  BOARD_ARTIFACT_KEY,
  VALIDATION_STAGE_ID,
} from '@/lib/problem-validation/artifacts/keys';
import {
  emptyBoardDraft,
  momTestEvidenceFieldsSchema,
  type BoardDraft,
  type InterviewRecord,
} from '@/lib/problem-validation/artifacts/board-schema';
import { evaluateMomTestPass } from '@/lib/problem-validation/board/quality-checklist';
import { computeBoardRollups } from '@/lib/problem-validation/board/rollups';
import { resolveInterviewSourceText } from '@/lib/problem-validation/extract/interview-source';
import { runMomTestExtract } from '@/lib/problem-validation/extract/mom-test-evidence';
import {
  prereqJson,
  requireBoardMutable,
} from '@/lib/problem-validation/prerequisites';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

async function loadBoard(tenantId: string, userId: string): Promise<{
  draft: BoardDraft;
  locked: boolean;
}> {
  const existing = await getLatestArtifact({ tenantId, userId, artifactKey: BOARD_ARTIFACT_KEY });
  if (!existing) {
    return { draft: emptyBoardDraft(), locked: false };
  }
  const payload = existing.payload as { draft?: BoardDraft } | BoardDraft;
  const draft =
    payload && typeof payload === 'object' && 'draft' in payload && payload.draft
      ? { ...emptyBoardDraft(), ...payload.draft }
      : { ...emptyBoardDraft(), ...(payload as BoardDraft) };
  return { draft, locked: existing.status === 'locked' };
}

async function persistBoard(input: {
  tenantId: string;
  userId: string;
  draft: BoardDraft;
  locked: boolean;
}) {
  const draft = {
    ...input.draft,
    rollups: computeBoardRollups({
      interviews: input.draft.interviews || [],
      funnelByExperiment: input.draft.funnelByExperiment,
    }),
    status: input.locked ? ('COMPLETED & LOCKED' as const) : input.draft.status,
  };
  if (input.locked) {
    return updateLockedArtifactPayload({
      tenantId: input.tenantId,
      userId: input.userId,
      artifactKey: BOARD_ARTIFACT_KEY,
      payload: { draft, locked: draft },
    });
  }
  return upsertDraftArtifact({
    tenantId: input.tenantId,
    userId: input.userId,
    stageId: VALIDATION_STAGE_ID,
    artifactKey: BOARD_ARTIFACT_KEY,
    payload: { draft },
  });
}

/** Run extract on an interview's source text → evidence draft */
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

  const interviewId =
    typeof body === 'object' && body && 'interviewId' in body
      ? String((body as { interviewId: unknown }).interviewId || '')
      : '';
  if (!interviewId) {
    return NextResponse.json({ error: 'interviewId is required' }, { status: 400 });
  }

  const { draft, locked } = await loadBoard(user.tenantId, user.userId);
  const idx = draft.interviews.findIndex((i) => i.id === interviewId);
  if (idx < 0) {
    return NextResponse.json({ error: 'Interview not found' }, { status: 404 });
  }

  const interview = draft.interviews[idx];
  const sourceText = resolveInterviewSourceText(interview.source);
  if (!sourceText) {
    return NextResponse.json(
      { error: 'Paste notes/transcript or upload a text-extractable file first' },
      { status: 400 },
    );
  }

  const { draft: evidenceDraft, model } = runMomTestExtract({
    sourceText,
    segmentId: interview.segmentId,
  });

  const nextInterview: InterviewRecord = {
    ...interview,
    source: {
      ...interview.source,
      extractedPlainText: interview.source.extractedPlainText || sourceText,
      sourceKind:
        interview.source.uploadIds?.length && (interview.source.pastedText || '').trim()
          ? 'paste_and_file'
          : (interview.source.pastedText || '').trim()
            ? 'paste'
            : 'file',
    },
    extract: {
      status: 'ready',
      draft: evidenceDraft,
      model,
      extractedAt: new Date().toISOString(),
    },
    momTestPass: false,
    rejectionReason: 'EXTRACT_NOT_CONFIRMED',
  };

  const interviews = [...draft.interviews];
  interviews[idx] = nextInterview;
  const nextDraft = { ...draft, interviews };
  await persistBoard({
    tenantId: user.tenantId,
    userId: user.userId,
    draft: nextDraft,
    locked,
  });
  await updateValidationCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'board',
    currentScreen: 'form',
  });

  return NextResponse.json({ interview: nextInterview, draft: nextDraft });
}

/** Confirm/edit evidence → board result row + quality checklist evaluation */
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

  const interviewId =
    typeof body === 'object' && body && 'interviewId' in body
      ? String((body as { interviewId: unknown }).interviewId || '')
      : '';
  if (!interviewId) {
    return NextResponse.json({ error: 'interviewId is required' }, { status: 400 });
  }

  const evidenceRaw =
    typeof body === 'object' && body && 'evidence' in body
      ? (body as { evidence: unknown }).evidence
      : null;
  const checklistRaw =
    typeof body === 'object' && body && 'qualityChecklist' in body
      ? (body as { qualityChecklist: unknown }).qualityChecklist
      : null;

  const evidenceParsed = momTestEvidenceFieldsSchema.safeParse(evidenceRaw);
  if (!evidenceParsed.success) {
    return NextResponse.json(
      { error: 'Invalid evidence fields', details: evidenceParsed.error.flatten() },
      { status: 400 },
    );
  }

  if (!checklistRaw || typeof checklistRaw !== 'object') {
    return NextResponse.json({ error: 'qualityChecklist is required' }, { status: 400 });
  }

  const checklist = checklistRaw as InterviewRecord['qualityChecklist'];
  if (
    !checklist ||
    typeof checklist.talkRatioBand !== 'string' ||
    typeof checklist.noPitchAttestation !== 'boolean' ||
    typeof checklist.hasQuantifiedPastAnchor !== 'boolean' ||
    typeof checklist.networkTypeRecorded !== 'boolean'
  ) {
    return NextResponse.json({ error: 'Incomplete quality checklist' }, { status: 400 });
  }

  const { draft, locked } = await loadBoard(user.tenantId, user.userId);
  const idx = draft.interviews.findIndex((i) => i.id === interviewId);
  if (idx < 0) {
    return NextResponse.json({ error: 'Interview not found' }, { status: 404 });
  }

  const interview = draft.interviews[idx];
  const gateResult = evaluateMomTestPass({
    source: interview.source,
    extractConfirmed: true,
    evidence: evidenceParsed.data,
    checklist,
  });

  const nextInterview: InterviewRecord = {
    ...interview,
    evidence: evidenceParsed.data,
    extract: {
      ...interview.extract,
      status: 'confirmed',
      confirmed: evidenceParsed.data,
      confirmedAt: new Date().toISOString(),
    },
    qualityChecklist: checklist,
    momTestPass: gateResult.pass,
    rejectionReason: gateResult.pass ? undefined : gateResult.reason,
  };

  const interviews = [...draft.interviews];
  interviews[idx] = nextInterview;
  const nextDraft = { ...draft, interviews };
  await persistBoard({
    tenantId: user.tenantId,
    userId: user.userId,
    draft: nextDraft,
    locked,
  });

  return NextResponse.json({
    interview: nextInterview,
    draft: {
      ...nextDraft,
      rollups: computeBoardRollups({ interviews, funnelByExperiment: nextDraft.funnelByExperiment }),
    },
  });
}
