import { NextRequest, NextResponse } from 'next/server';
import { getLatestArtifact, lockArtifact, upsertDraftArtifact } from '@/lib/founder-fit/artifacts/store';
import { updateMarketResearchCursor } from '@/lib/founder-fit/progress';
import {
  DOSSIER_ARTIFACT_KEY,
  dossierDraftSchema,
  dossierLockedSchema,
  emptyDossierDraft,
  type DossierDraft,
  type DossierLocked,
} from '@/lib/market-research/artifacts/dossier-schema';
import { MARKET_RESEARCH_STAGE_ID, SCOPE_ARTIFACT_KEY } from '@/lib/market-research/artifacts/keys';
import { scoreDossierConfidence } from '@/lib/market-research/confidence/score';
import {
  researchScopeLockedSchema,
} from '@/lib/market-research/artifacts/scope-schema';
import {
  prereqJson,
  requireMarketResearchUnlocked,
  requireSecondaryWritable,
} from '@/lib/market-research/prerequisites';
import { projectDossierFacts } from '@/lib/market-research/project';
import { startMarketResearchSuite } from '@/lib/market-research/research/run-suite';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function readDraft(payload: unknown): DossierDraft {
  const obj = payload as { draft?: unknown } | null;
  const parsed = dossierDraftSchema.safeParse(obj?.draft ?? payload ?? {});
  return parsed.success ? parsed.data : emptyDossierDraft();
}

export async function PUT(request: NextRequest) {
  const gate = await requireSecondaryWritable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = dossierDraftSchema.safeParse(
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
    artifactKey: DOSSIER_ARTIFACT_KEY,
    payload: { draft: parsed.data },
  });

  await updateMarketResearchCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'secondary',
    currentScreen: screen,
  });

  return NextResponse.json({ artifact, draft: parsed.data });
}

/** POST: action=run | action=lock (default lock when dossier ready). */
export async function POST(request: NextRequest) {
  const session = await requireMarketResearchUnlocked();
  if (!session.ok) return prereqJson(session.failure);
  const user = session.user;

  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const action =
    typeof body === 'object' && body && 'action' in body
      ? String((body as { action?: unknown }).action || 'lock')
      : 'lock';

  if (action === 'run') {
    const writable = await requireSecondaryWritable();
    if (!writable.ok) return prereqJson(writable.failure);

    const scopeArtifact = await getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: SCOPE_ARTIFACT_KEY,
    });
    const scopeParsed = researchScopeLockedSchema.safeParse(
      (scopeArtifact?.payload as { locked?: unknown })?.locked,
    );
    if (!scopeParsed.success) {
      return NextResponse.json({ error: 'Locked research scope required' }, { status: 403 });
    }

    const started = await startMarketResearchSuite({
      tenantId: user.tenantId,
      userId: user.userId,
      scope: scopeParsed.data,
    });

    const existing = await getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: DOSSIER_ARTIFACT_KEY,
    });
    const base = readDraft(existing?.payload);
    const nextDraft: DossierDraft = started.dossier
      ? {
          ...started.dossier,
          researchJobIds: [...new Set([...(base.researchJobIds || []), started.jobId])],
        }
      : {
          ...base,
          researchJobIds: [...new Set([...(base.researchJobIds || []), started.jobId])],
        };

    const artifact = await upsertDraftArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      stageId: MARKET_RESEARCH_STAGE_ID,
      artifactKey: DOSSIER_ARTIFACT_KEY,
      payload: { draft: nextDraft },
    });

    await updateMarketResearchCursor({
      tenantId: user.tenantId,
      userId: user.userId,
      currentStep: 'secondary',
      currentScreen: 'form',
    });

    return NextResponse.json({
      jobId: started.jobId,
      providerId: started.providerId,
      status: started.status,
      draft: nextDraft,
      artifact,
    });
  }

  // lock
  const existing = await getLatestArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    artifactKey: DOSSIER_ARTIFACT_KEY,
  });
  if (existing?.status === 'locked') {
    return NextResponse.json({ artifact: existing, locked: true });
  }

  const draftInput =
    typeof body === 'object' && body && 'draft' in body
      ? (body as { draft: unknown }).draft
      : undefined;
  const draft =
    draftInput != null
      ? dossierDraftSchema.parse(draftInput)
      : readDraft(existing?.payload);

  if (!draft.researchJobIds?.length && !draft.quantitative?.macroSize) {
    return NextResponse.json(
      { error: 'Run secondary research before locking the dossier' },
      { status: 400 },
    );
  }

  const scopeArtifact = await getLatestArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    artifactKey: SCOPE_ARTIFACT_KEY,
  });
  const scopeParsed = researchScopeLockedSchema.safeParse(
    (scopeArtifact?.payload as { locked?: unknown })?.locked,
  );
  if (!scopeParsed.success) {
    return NextResponse.json({ error: 'Locked research scope required' }, { status: 403 });
  }

  const scored = scoreDossierConfidence(draft, {
    primaryMarketRegion: scopeParsed.data.primaryMarketRegion,
    targetAcvUsd: scopeParsed.data.targetAcvFloorUsd,
  });

  const locked: DossierLocked = {
    ...draft,
    status: 'COMPLETED & LOCKED',
    scopeRef: SCOPE_ARTIFACT_KEY,
    researchJobIds: draft.researchJobIds || [],
    variableConfidence: scored.variableConfidence,
    overallConfidencePct: scored.overallConfidencePct,
    jtbdPainClusters: draft.jtbdPainClusters || [],
  };

  const parsedLocked = dossierLockedSchema.safeParse(locked);
  if (!parsedLocked.success) {
    return NextResponse.json(
      { error: 'Dossier lock invalid', details: parsedLocked.error.flatten() },
      { status: 400 },
    );
  }

  const artifact = await lockArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: MARKET_RESEARCH_STAGE_ID,
    artifactKey: DOSSIER_ARTIFACT_KEY,
    payload: { draft, locked: parsedLocked.data },
  });

  await projectDossierFacts({
    tenantId: user.tenantId,
    userId: user.userId,
    locked: parsedLocked.data,
    status: 'committed',
    sourceVersion: artifact.version,
  });

  await updateMarketResearchCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'sufficiency',
    currentScreen: 'explainer',
  });

  return NextResponse.json({
    artifact,
    locked: true,
    payload: parsedLocked.data,
    belowThreshold: scored.belowThreshold,
    insufficientKeys: scored.insufficientKeys,
  });
}
