import { NextRequest, NextResponse } from 'next/server';
import { getLatestArtifact, lockArtifact, upsertDraftArtifact } from '@/lib/founder-fit/artifacts/store';
import { updateMarketResearchCursor } from '@/lib/founder-fit/progress';
import {
  DOSSIER_ARTIFACT_KEY,
  dossierDraftSchema,
  emptyDossierDraft,
  type DossierDraft,
} from '@/lib/market-research/artifacts/dossier-schema';
import {
  MARKET_RESEARCH_STAGE_ID,
  PRIMARY_LOG_ARTIFACT_KEY,
  SCOPE_ARTIFACT_KEY,
} from '@/lib/market-research/artifacts/keys';
import {
  emptyPrimaryLogDraft,
  primaryLogDraftSchema,
  primaryLogLockedSchema,
  type PrimaryLogDraft,
  type PrimaryLogLocked,
} from '@/lib/market-research/artifacts/primary-log-schema';
import { researchScopeLockedSchema } from '@/lib/market-research/artifacts/scope-schema';
import {
  prereqJson,
  requireMarketResearchUnlocked,
  requireSufficiencyWritable,
} from '@/lib/market-research/prerequisites';
import { projectPrimaryLogFacts } from '@/lib/market-research/project';
import {
  buildSufficiencyDraft,
  mergeSufficiencyResults,
  sufficiencyGateReady,
} from '@/lib/market-research/sufficiency/generate-tasks';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function readDossier(payload: unknown): DossierDraft {
  const obj = payload as { draft?: unknown; locked?: unknown } | null;
  const locked = dossierDraftSchema.safeParse(obj?.locked);
  if (locked.success) return locked.data;
  const draft = dossierDraftSchema.safeParse(obj?.draft ?? payload ?? {});
  return draft.success ? draft.data : emptyDossierDraft();
}

function readPrimary(payload: unknown): PrimaryLogDraft {
  const obj = payload as { draft?: unknown } | null;
  const parsed = primaryLogDraftSchema.safeParse(obj?.draft ?? payload ?? {});
  return parsed.success ? parsed.data : emptyPrimaryLogDraft();
}

async function loadContext(tenantId: string, userId: string) {
  const [scopeArtifact, dossierArtifact, primaryArtifact] = await Promise.all([
    getLatestArtifact({ tenantId, userId, artifactKey: SCOPE_ARTIFACT_KEY }),
    getLatestArtifact({ tenantId, userId, artifactKey: DOSSIER_ARTIFACT_KEY }),
    getLatestArtifact({ tenantId, userId, artifactKey: PRIMARY_LOG_ARTIFACT_KEY }),
  ]);
  const scope = researchScopeLockedSchema.safeParse(
    (scopeArtifact?.payload as { locked?: unknown })?.locked,
  );
  return {
    scope: scope.success ? scope.data : null,
    dossier: readDossier(dossierArtifact?.payload),
    dossierLocked: dossierArtifact?.status === 'locked',
    primary: readPrimary(primaryArtifact?.payload),
    primaryArtifact,
  };
}

export async function GET() {
  const gate = await requireMarketResearchUnlocked();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;
  const ctx = await loadContext(user.tenantId, user.userId);
  if (!ctx.scope || !ctx.dossierLocked) {
    return NextResponse.json(
      { error: 'Locked secondary dossier required' },
      { status: 403 },
    );
  }

  let draft = ctx.primary;
  if (!(draft.tasks || []).length && draft.confidenceBeforePct == null) {
    draft = buildSufficiencyDraft({ dossier: ctx.dossier, scope: ctx.scope });
    await upsertDraftArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      stageId: MARKET_RESEARCH_STAGE_ID,
      artifactKey: PRIMARY_LOG_ARTIFACT_KEY,
      payload: { draft },
    });
  }

  return NextResponse.json({
    draft,
    autoPass: (draft.tasks || []).length === 0 && (draft.confidenceAfterPct ?? 0) >= 70,
  });
}

export async function PUT(request: NextRequest) {
  const gate = await requireSufficiencyWritable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = primaryLogDraftSchema.safeParse(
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

  const ctx = await loadContext(user.tenantId, user.userId);
  if (!ctx.scope || !ctx.dossierLocked) {
    return NextResponse.json(
      { error: 'Locked secondary dossier required' },
      { status: 403 },
    );
  }

  const merged = mergeSufficiencyResults({
    draft: parsed.data,
    dossier: ctx.dossier,
    scope: ctx.scope,
  });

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
    artifactKey: PRIMARY_LOG_ARTIFACT_KEY,
    payload: { draft: merged },
  });

  await updateMarketResearchCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'sufficiency',
    currentScreen: screen,
  });

  return NextResponse.json({ artifact, draft: merged });
}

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

  const ctx = await loadContext(user.tenantId, user.userId);
  if (!ctx.scope || !ctx.dossierLocked) {
    return NextResponse.json(
      { error: 'Locked secondary dossier required' },
      { status: 403 },
    );
  }

  if (action === 'init') {
    const writable = await requireSufficiencyWritable();
    if (!writable.ok) return prereqJson(writable.failure);
    const draft = buildSufficiencyDraft({ dossier: ctx.dossier, scope: ctx.scope });
    const artifact = await upsertDraftArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      stageId: MARKET_RESEARCH_STAGE_ID,
      artifactKey: PRIMARY_LOG_ARTIFACT_KEY,
      payload: { draft },
    });
    return NextResponse.json({
      draft,
      artifact,
      autoPass: (draft.tasks || []).length === 0,
    });
  }

  // lock
  if (ctx.primaryArtifact?.status === 'locked') {
    return NextResponse.json({ artifact: ctx.primaryArtifact, locked: true });
  }

  const draftInput =
    typeof body === 'object' && body && 'draft' in body
      ? (body as { draft: unknown }).draft
      : undefined;
  let draft =
    draftInput != null
      ? primaryLogDraftSchema.parse(draftInput)
      : ctx.primary.tasks?.length
        ? ctx.primary
        : buildSufficiencyDraft({ dossier: ctx.dossier, scope: ctx.scope });

  draft = mergeSufficiencyResults({
    draft,
    dossier: ctx.dossier,
    scope: ctx.scope,
  });

  const ready = sufficiencyGateReady(draft);
  if (!ready.ok) {
    return NextResponse.json({ error: ready.reason || 'Gate not ready' }, { status: 400 });
  }

  const locked: PrimaryLogLocked = {
    status: 'COMPLETED & LOCKED',
    dossierRef: DOSSIER_ARTIFACT_KEY,
    gate: {
      enteredBelowThreshold: (draft.confidenceBeforePct ?? 100) < 70,
      thresholdPct: 70,
      confidenceBeforePct: draft.confidenceBeforePct ?? 0,
      confidenceAfterPct: draft.confidenceAfterPct ?? 0,
      unlockedSizing: true,
    },
    tasks: draft.tasks || [],
    mergedVariableConfidence: draft.mergedVariableConfidence || [],
    founderVerifiedAt: new Date().toISOString(),
  };

  const parsedLocked = primaryLogLockedSchema.safeParse(locked);
  if (!parsedLocked.success) {
    return NextResponse.json(
      { error: 'Primary log lock invalid', details: parsedLocked.error.flatten() },
      { status: 400 },
    );
  }

  const artifact = await lockArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: MARKET_RESEARCH_STAGE_ID,
    artifactKey: PRIMARY_LOG_ARTIFACT_KEY,
    payload: { draft, locked: parsedLocked.data },
  });

  await projectPrimaryLogFacts({
    tenantId: user.tenantId,
    userId: user.userId,
    locked: parsedLocked.data,
    status: 'committed',
    sourceVersion: artifact.version,
  });

  await updateMarketResearchCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'sizing',
    currentScreen: 'explainer',
  });

  return NextResponse.json({
    artifact,
    locked: true,
    payload: parsedLocked.data,
  });
}
