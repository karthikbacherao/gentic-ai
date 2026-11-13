import { NextRequest, NextResponse } from 'next/server';
import { getLatestArtifact, lockArtifact, upsertDraftArtifact } from '@/lib/founder-fit/artifacts/store';
import { updateValidationCursor } from '@/lib/founder-fit/progress';
import {
  ICP_ARTIFACT_KEY,
  PLAYBOOK_ARTIFACT_KEY,
  VALIDATION_STAGE_ID,
} from '@/lib/problem-validation/artifacts/keys';
import type { Stage41IcpArtifact } from '@/lib/problem-validation/artifacts/icp-schema';
import {
  playbookDraftSchema,
  playbookMomTestComplete,
  stage42PlaybookArtifactSchema,
} from '@/lib/problem-validation/artifacts/playbook-schema';
import {
  generateStubMomTestPlans,
  generateStubOutreachPlans,
} from '@/lib/problem-validation/playbook/generate-playbook';
import {
  prereqJson,
  requirePlaybookWritable,
  requireValidationUnlocked,
} from '@/lib/problem-validation/prerequisites';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function lockedIcpFromArtifact(
  artifact: Awaited<ReturnType<typeof getLatestArtifact>>,
): Stage41IcpArtifact | null {
  if (!artifact || artifact.status !== 'locked') return null;
  const payload = artifact.payload as { locked?: Stage41IcpArtifact } | Stage41IcpArtifact;
  if (payload && typeof payload === 'object' && 'locked' in payload && payload.locked) {
    return payload.locked;
  }
  if (payload && typeof payload === 'object' && 'prioritizedSegments' in payload) {
    return payload as Stage41IcpArtifact;
  }
  return null;
}

/** Step 1 outreach (`?step=outreach`) or Step 2 Mom Test (`?step=mom_test`). */
export async function GET(request: NextRequest) {
  const gate = await requireValidationUnlocked();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const existing = await getLatestArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    artifactKey: PLAYBOOK_ARTIFACT_KEY,
  });
  if (existing?.status === 'locked') {
    return NextResponse.json({ locked: true, artifact: existing });
  }

  const stepParam = request.nextUrl.searchParams.get('step') || 'outreach';

  if (stepParam === 'mom_test') {
    const current =
      existing?.payload &&
      typeof existing.payload === 'object' &&
      'draft' in existing.payload
        ? playbookDraftSchema.safeParse((existing.payload as { draft: unknown }).draft)
        : null;
    if (!current?.success || !current.data.experiments.length) {
      return NextResponse.json(
        { error: 'Generate outreach plans before Mom Test scripts' },
        { status: 400 },
      );
    }
    const draft = generateStubMomTestPlans(current.data);
    await upsertDraftArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      stageId: VALIDATION_STAGE_ID,
      artifactKey: PLAYBOOK_ARTIFACT_KEY,
      payload: { draft },
    });
    await updateValidationCursor({
      tenantId: user.tenantId,
      userId: user.userId,
      currentStep: 'playbook',
      currentScreen: 'form',
    });
    return NextResponse.json({ draft });
  }

  const icpArt = await getLatestArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    artifactKey: ICP_ARTIFACT_KEY,
  });
  const icp = lockedIcpFromArtifact(icpArt);
  if (!icp) {
    return NextResponse.json({ error: 'ICP prioritization must be locked first' }, { status: 403 });
  }

  const draft = generateStubOutreachPlans(icp);
  await upsertDraftArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: VALIDATION_STAGE_ID,
    artifactKey: PLAYBOOK_ARTIFACT_KEY,
    payload: { draft },
  });
  await updateValidationCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'playbook',
    currentScreen: 'form',
  });

  return NextResponse.json({ draft });
}

export async function PUT(request: NextRequest) {
  const gate = await requirePlaybookWritable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = playbookDraftSchema.safeParse(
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

  const artifact = await upsertDraftArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: VALIDATION_STAGE_ID,
    artifactKey: PLAYBOOK_ARTIFACT_KEY,
    payload: { draft: parsed.data },
  });

  await updateValidationCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'playbook',
    currentScreen: 'form',
  });

  return NextResponse.json({ artifact, draft: parsed.data });
}

export async function POST(request: NextRequest) {
  const gate = await requirePlaybookWritable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const draftParsed = playbookDraftSchema.safeParse(
    typeof body === 'object' && body && 'draft' in body
      ? (body as { draft: unknown }).draft
      : body,
  );
  if (!draftParsed.success) {
    return NextResponse.json(
      { error: 'Invalid playbook draft', details: draftParsed.error.flatten() },
      { status: 400 },
    );
  }

  if (draftParsed.data.experiments.length !== 5) {
    return NextResponse.json({ error: 'Playbook must include 5 experiments' }, { status: 400 });
  }
  if (!playbookMomTestComplete(draftParsed.data)) {
    return NextResponse.json(
      { error: 'Generate Mom Test questions for all segments before locking' },
      { status: 400 },
    );
  }

  const locked = {
    status: 'COMPLETED & LOCKED' as const,
    schemaVersion: '4.2.0' as const,
    icpRef: ICP_ARTIFACT_KEY,
    totalPlannedOutreachLeads: draftParsed.data.totalPlannedOutreachLeads,
    totalTargetInterviews: draftParsed.data.totalTargetInterviews,
    experiments: draftParsed.data.experiments,
    antiBiasRules: [
      'NO_SOLUTION_PITCHING',
      'PAST_BEHAVIOR_ANCHOR_ONLY',
      'FOUNDER_TALK_RATIO_MAX_35_PERCENT',
      'MANDATORY_ARTIFACT_REQUEST',
    ],
    executiveMemoMarkdown: `Stage 2 playbook locked: ${draftParsed.data.totalPlannedOutreachLeads} planned leads → ${draftParsed.data.totalTargetInterviews} target interviews across E1–E5.`,
  };

  const parsed = stage42PlaybookArtifactSchema.safeParse(locked);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid playbook lock payload', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  await upsertDraftArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: VALIDATION_STAGE_ID,
    artifactKey: PLAYBOOK_ARTIFACT_KEY,
    payload: { draft: draftParsed.data, locked: parsed.data },
  });

  const artifact = await lockArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: VALIDATION_STAGE_ID,
    artifactKey: PLAYBOOK_ARTIFACT_KEY,
    payload: { draft: draftParsed.data, locked: parsed.data },
  });

  await updateValidationCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'playbook',
    currentScreen: 'form',
  });

  return NextResponse.json({ artifact, locked: parsed.data });
}
