import { NextRequest, NextResponse } from 'next/server';
import { ideationFrameworkLibrary } from '@/cms/ideation';
import { getLatestArtifact, lockArtifact, upsertDraftArtifact } from '@/lib/founder-fit/artifacts/store';
import { updateIdeationCursor } from '@/lib/founder-fit/progress';
import {
  FRAMEWORK_ARTIFACT_KEY,
  frameworkDraftSchema,
  ideationFrameworkIdSchema,
  type FrameworkLocked,
} from '@/lib/ideation/artifacts/framework-schema';
import { IDEATION_STAGE_ID } from '@/lib/ideation/artifacts/keys';
import { loadPhase1Context } from '@/lib/ideation/load-phase1-context';
import { projectFrameworkFacts } from '@/lib/ideation/project';
import {
  prereqJson,
  requireFrameworkWritable,
  requireIdeationUnlocked,
} from '@/lib/ideation/prerequisites';
import { recommendFramework } from '@/lib/ideation/scoring/framework-recommend';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function PUT(request: NextRequest) {
  const gate = await requireFrameworkWritable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = frameworkDraftSchema.safeParse(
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
    artifactKey: FRAMEWORK_ARTIFACT_KEY,
    payload: parsed.data,
  });

  await updateIdeationCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'framework',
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
    artifactKey: FRAMEWORK_ARTIFACT_KEY,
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
  const draftParsed = frameworkDraftSchema.safeParse(draftInput);
  const selected = ideationFrameworkIdSchema.safeParse(draftParsed.success ? draftParsed.data.selectedFramework : undefined);
  if (!selected.success) {
    return NextResponse.json({ error: 'Select a framework to continue' }, { status: 400 });
  }

  const phase1 = await loadPhase1Context(user.tenantId, user.userId);
  const recommendation = recommendFramework({
    primaryArchetype: phase1.primaryArchetype,
    competencyGaps: phase1.competencyGaps,
    valueVector: phase1.anchors.primaryValueVector,
    buyerClass: phase1.anchors.buyerClass,
  });

  const meta = ideationFrameworkLibrary[selected.data];
  const locked: FrameworkLocked = {
    selectedFramework: selected.data,
    agentRecommendedFramework: recommendation.primary,
    secondaryRecommended: recommendation.secondary,
    recommendationAccepted: selected.data === recommendation.primary,
    rationale: draftParsed.success && draftParsed.data.rationale
      ? draftParsed.data.rationale
      : recommendation.rationaleMarkdown,
    activatedExplainerRef: `cms:ideationFrameworkLibrary.${selected.data}`,
    activatedPromptEngine: meta.promptEngineId,
  };

  const artifact = await lockArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: IDEATION_STAGE_ID,
    artifactKey: FRAMEWORK_ARTIFACT_KEY,
    payload: { draft: draftParsed.success ? draftParsed.data : { selectedFramework: selected.data }, locked },
  });

  await projectFrameworkFacts({
    tenantId: user.tenantId,
    userId: user.userId,
    locked,
    status: 'committed',
    sourceVersion: artifact.version,
  });

  await updateIdeationCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'discovery',
    currentScreen: 'explainer',
  });

  return NextResponse.json({ artifact, locked: true, payload: locked });
}
