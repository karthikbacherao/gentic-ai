import { NextRequest, NextResponse } from 'next/server';
import { getLatestArtifact, lockArtifact, upsertDraftArtifact } from '@/lib/founder-fit/artifacts/store';
import { updateMarketResearchCursor } from '@/lib/founder-fit/progress';
import { MARKET_RESEARCH_STAGE_ID, SCOPE_ARTIFACT_KEY } from '@/lib/market-research/artifacts/keys';
import {
  researchScopeDraftSchema,
  researchScopeLockedSchema,
  type ResearchScopeLocked,
} from '@/lib/market-research/artifacts/scope-schema';
import { loadMarketResearchIngest } from '@/lib/market-research/load-context';
import {
  prereqJson,
  requireMarketResearchUnlocked,
  requireScopeWritable,
} from '@/lib/market-research/prerequisites';
import { projectScopeFacts } from '@/lib/market-research/project';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function PUT(request: NextRequest) {
  const gate = await requireScopeWritable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = researchScopeDraftSchema.safeParse(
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
    stageId: MARKET_RESEARCH_STAGE_ID,
    artifactKey: SCOPE_ARTIFACT_KEY,
    payload: { draft: parsed.data },
  });

  await updateMarketResearchCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'scope',
    currentScreen: screen,
  });

  return NextResponse.json({ artifact, draft: parsed.data });
}

export async function POST(request: NextRequest) {
  const session = await requireMarketResearchUnlocked();
  if (!session.ok) return prereqJson(session.failure);
  const user = session.user;

  const existing = await getLatestArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    artifactKey: SCOPE_ARTIFACT_KEY,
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
  const draftParsed = researchScopeDraftSchema.safeParse(draftInput);
  if (!draftParsed.success) {
    return NextResponse.json(
      { error: 'Invalid scope draft', details: draftParsed.error.flatten() },
      { status: 400 },
    );
  }

  const context = await loadMarketResearchIngest(user.tenantId, user.userId);
  const draft = { ...context.ingested.draft, ...draftParsed.data };

  if (!draft.primaryHypothesisId) {
    return NextResponse.json(
      { error: 'Select a primary hypothesis to size' },
      { status: 400 },
    );
  }
  if (!draft.primaryMarketRegion || !draft.geoSourcePackId) {
    return NextResponse.json(
      { error: 'Primary market region / geo pack is required' },
      { status: 400 },
    );
  }
  if (!draft.queuedQueries?.length) {
    return NextResponse.json({ error: 'Queued research queries are required' }, { status: 400 });
  }

  const locked: ResearchScopeLocked = {
    status: 'COMPLETED & LOCKED',
    ingestedPhase1Ref: context.ingested.phase1Ref,
    ingestedPhase2Ref: context.ingested.phase2Ref,
    primaryHypothesisId: draft.primaryHypothesisId,
    siblingHypothesisIds: draft.siblingHypothesisIds || [],
    ventureArchetype: draft.ventureArchetype || 'bootstrapped',
    minTamThresholdUsd: draft.minTamThresholdUsd ?? 10_000_000,
    targetAcvFloorUsd: draft.targetAcvFloorUsd || 10000,
    primaryMarketRegion: draft.primaryMarketRegion,
    geography: {
      include: draft.geography?.include?.length
        ? draft.geography.include
        : [draft.primaryMarketRegion],
      exclude: draft.geography?.exclude || [],
    },
    geoSourcePackId: draft.geoSourcePackId,
    buyerPersona: {
      title: draft.buyerPersona?.title || 'Decision maker',
      department: draft.buyerPersona?.department,
      firmographics: draft.buyerPersona?.firmographics,
    },
    runwayMonths: draft.runwayMonths || 12,
    validationBudgetUsd: draft.validationBudgetUsd ?? 1500,
    impliedCacCeilingUsd: draft.impliedCacCeilingUsd,
    statusQuoWorkarounds: draft.statusQuoWorkarounds || [],
    painSeverityNotes: draft.painSeverityNotes,
    fmfGaps: draft.fmfGaps || [],
    queuedQueries: draft.queuedQueries,
    researchScopeUnlocked: true,
    founderConfirmedAt: new Date().toISOString(),
  };

  const parsedLocked = researchScopeLockedSchema.safeParse(locked);
  if (!parsedLocked.success) {
    return NextResponse.json(
      { error: 'Scope lock invalid', details: parsedLocked.error.flatten() },
      { status: 400 },
    );
  }

  const artifact = await lockArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: MARKET_RESEARCH_STAGE_ID,
    artifactKey: SCOPE_ARTIFACT_KEY,
    payload: { draft, locked: parsedLocked.data },
  });

  await projectScopeFacts({
    tenantId: user.tenantId,
    userId: user.userId,
    locked: parsedLocked.data,
    status: 'committed',
    sourceVersion: artifact.version,
  });

  await updateMarketResearchCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'secondary',
    currentScreen: 'explainer',
  });

  return NextResponse.json({
    artifact,
    locked: true,
    payload: parsedLocked.data,
  });
}
