import { NextRequest, NextResponse } from 'next/server';
import { getLatestArtifact, lockArtifact, upsertDraftArtifact } from '@/lib/founder-fit/artifacts/store';
import {
  BOUNDARY_ARTIFACT_KEY,
  boundaryDraftSchema,
  opportunityGridSpecSchema,
  type BoundaryLocked,
} from '@/lib/ideation/artifacts/boundary-schema';
import { IDEATION_STAGE_ID } from '@/lib/ideation/artifacts/keys';
import { loadPhase1Context } from '@/lib/ideation/load-phase1-context';
import { ingestBoundaryFromPhase1 } from '@/lib/ideation/phase1-ingest';
import { projectBoundaryFacts } from '@/lib/ideation/project';
import { prereqJson, requireBoundaryWritable, requireIdeationUnlocked } from '@/lib/ideation/prerequisites';
import { updateIdeationCursor } from '@/lib/founder-fit/progress';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function PUT(request: NextRequest) {
  const gate = await requireBoundaryWritable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = boundaryDraftSchema.safeParse(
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
    artifactKey: BOUNDARY_ARTIFACT_KEY,
    payload: parsed.data,
  });

  await updateIdeationCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'boundary',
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
    artifactKey: BOUNDARY_ARTIFACT_KEY,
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
  const draftParsed = boundaryDraftSchema.safeParse(draftInput);
  if (!draftParsed.success) {
    return NextResponse.json(
      { error: 'Invalid boundary draft', details: draftParsed.error.flatten() },
      { status: 400 },
    );
  }

  const phase1 = await loadPhase1Context(user.tenantId, user.userId);
  const fallback = ingestBoundaryFromPhase1(phase1.ingest).grid;
  const gridParsed = opportunityGridSpecSchema.safeParse({
    ...fallback,
    ...draftParsed.data.opportunityGridSpec,
  });
  if (!gridParsed.success) {
    return NextResponse.json(
      { error: 'Boundary incomplete', details: gridParsed.error.flatten() },
      { status: 400 },
    );
  }

  const locked: BoundaryLocked = {
    status: 'COMPLETED & LOCKED',
    ingestedPhase1Ref: phase1.ingest.phase1Ref || 'phase_1_master',
    opportunityGridSpec: gridParsed.data,
    searchBoundaryUnlocked: true,
    founderConfirmedAt: new Date().toISOString(),
  };

  const artifact = await lockArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: IDEATION_STAGE_ID,
    artifactKey: BOUNDARY_ARTIFACT_KEY,
    payload: { draft: draftParsed.data, locked },
  });

  await projectBoundaryFacts({
    tenantId: user.tenantId,
    userId: user.userId,
    locked,
    status: 'committed',
    sourceVersion: artifact.version,
  });

  await updateIdeationCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'framework',
    currentScreen: 'explainer',
  });

  return NextResponse.json({ artifact, locked: true, payload: locked });
}
