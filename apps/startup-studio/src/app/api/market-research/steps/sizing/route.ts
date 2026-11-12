import { NextRequest, NextResponse } from 'next/server';
import { getLatestArtifact, lockArtifact, upsertDraftArtifact } from '@/lib/founder-fit/artifacts/store';
import { setStageProgressStatus, updateMarketResearchCursor } from '@/lib/founder-fit/progress';
import {
  DOSSIER_ARTIFACT_KEY,
  dossierDraftSchema,
  emptyDossierDraft,
  type DossierDraft,
} from '@/lib/market-research/artifacts/dossier-schema';
import {
  MARKET_RESEARCH_STAGE_ID,
  PHASE3_MASTER_ARTIFACT_KEY,
  PRIMARY_LOG_ARTIFACT_KEY,
  SCOPE_ARTIFACT_KEY,
} from '@/lib/market-research/artifacts/keys';
import {
  phase3MasterSchema,
  type Phase3Master,
} from '@/lib/market-research/artifacts/phase3-master-schema';
import {
  emptyPrimaryLogDraft,
  primaryLogDraftSchema,
  primaryLogLockedSchema,
  type PrimaryLogDraft,
} from '@/lib/market-research/artifacts/primary-log-schema';
import { researchScopeLockedSchema } from '@/lib/market-research/artifacts/scope-schema';
import {
  prereqJson,
  requireMarketResearchUnlocked,
  requireSizingWritable,
} from '@/lib/market-research/prerequisites';
import { projectPhase3MasterFacts } from '@/lib/market-research/project';
import { assemblePhase3Master } from '@/lib/market-research/sizing/assemble-master';
import { buildAssumptionSliderBands } from '@/lib/market-research/sizing/assumption-bands';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function readAssumptions(body: unknown): {
  captureRatePct?: number;
  valueCaptureSharePct?: number;
  targetAcvUsd?: number;
} {
  if (!body || typeof body !== 'object') return {};
  const o = body as Record<string, unknown>;
  return {
    captureRatePct: typeof o.captureRatePct === 'number' ? o.captureRatePct : undefined,
    valueCaptureSharePct:
      typeof o.valueCaptureSharePct === 'number' ? o.valueCaptureSharePct : undefined,
    targetAcvUsd: typeof o.targetAcvUsd === 'number' ? o.targetAcvUsd : undefined,
  };
}

function readDossier(payload: unknown): DossierDraft {
  const obj = payload as { draft?: unknown; locked?: unknown } | null;
  const locked = dossierDraftSchema.safeParse(obj?.locked);
  if (locked.success) return locked.data;
  const draft = dossierDraftSchema.safeParse(obj?.draft ?? payload ?? {});
  return draft.success ? draft.data : emptyDossierDraft();
}

function readPrimary(payload: unknown): PrimaryLogDraft {
  const obj = payload as { draft?: unknown; locked?: unknown } | null;
  const locked = primaryLogLockedSchema.safeParse(obj?.locked);
  if (locked.success) {
    return {
      tasks: locked.data.tasks,
      mergedVariableConfidence: locked.data.mergedVariableConfidence,
      confidenceBeforePct: locked.data.gate.confidenceBeforePct,
      confidenceAfterPct: locked.data.gate.confidenceAfterPct,
    };
  }
  const draft = primaryLogDraftSchema.safeParse(obj?.draft ?? payload ?? {});
  return draft.success ? draft.data : emptyPrimaryLogDraft();
}

async function loadAll(tenantId: string, userId: string) {
  const [scopeA, dossierA, primaryA, phase3A] = await Promise.all([
    getLatestArtifact({ tenantId, userId, artifactKey: SCOPE_ARTIFACT_KEY }),
    getLatestArtifact({ tenantId, userId, artifactKey: DOSSIER_ARTIFACT_KEY }),
    getLatestArtifact({ tenantId, userId, artifactKey: PRIMARY_LOG_ARTIFACT_KEY }),
    getLatestArtifact({ tenantId, userId, artifactKey: PHASE3_MASTER_ARTIFACT_KEY }),
  ]);
  const scope = researchScopeLockedSchema.safeParse(
    (scopeA?.payload as { locked?: unknown })?.locked,
  );
  return {
    scope: scope.success ? scope.data : null,
    dossier: readDossier(dossierA?.payload),
    primary: readPrimary(primaryA?.payload),
    primaryLocked: primaryA?.status === 'locked',
    phase3Artifact: phase3A,
    phase3Locked: phase3A?.status === 'locked',
    phase3Payload: phase3A?.payload as { draft?: Phase3Master; locked?: Phase3Master } | null,
  };
}

export async function GET() {
  const gate = await requireMarketResearchUnlocked();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;
  const ctx = await loadAll(user.tenantId, user.userId);
  if (!ctx.scope || !ctx.primaryLocked) {
    return NextResponse.json(
      { error: 'Sufficiency gate must be locked first' },
      { status: 403 },
    );
  }

  const existing =
    ctx.phase3Payload?.locked ||
    ctx.phase3Payload?.draft ||
    null;

  const bands = buildAssumptionSliderBands({
    scope: ctx.scope,
    dossier: ctx.dossier,
    primary: ctx.primary,
  });

  return NextResponse.json({
    draft: existing,
    locked: ctx.phase3Locked,
    assumptionBands: bands,
  });
}

export async function PUT(request: NextRequest) {
  const gate = await requireSizingWritable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;
  const ctx = await loadAll(user.tenantId, user.userId);
  if (!ctx.scope || !ctx.primaryLocked) {
    return NextResponse.json(
      { error: 'Sufficiency gate must be locked first' },
      { status: 403 },
    );
  }

  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const assumptions = readAssumptions(body);

  const master = assemblePhase3Master({
    scope: ctx.scope,
    dossier: ctx.dossier,
    primary: ctx.primary,
    ...assumptions,
  });

  // Store as draft without COMPLETED status until lock
  const draftPayload = { ...master, status: 'COMPLETED & LOCKED' as const };

  const artifact = await upsertDraftArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: MARKET_RESEARCH_STAGE_ID,
    artifactKey: PHASE3_MASTER_ARTIFACT_KEY,
    payload: { draft: draftPayload },
  });

  await updateMarketResearchCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'sizing',
    currentScreen: 'report',
  });

  return NextResponse.json({ artifact, draft: draftPayload });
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

  const ctx = await loadAll(user.tenantId, user.userId);
  if (!ctx.scope || !ctx.primaryLocked) {
    return NextResponse.json(
      { error: 'Sufficiency gate must be locked first' },
      { status: 403 },
    );
  }

  if (action === 'compute') {
    const writable = await requireSizingWritable();
    if (!writable.ok) return prereqJson(writable.failure);

    const assumptions = readAssumptions(body);

    const master = assemblePhase3Master({
      scope: ctx.scope,
      dossier: ctx.dossier,
      primary: ctx.primary,
      ...assumptions,
    });

    const artifact = await upsertDraftArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      stageId: MARKET_RESEARCH_STAGE_ID,
      artifactKey: PHASE3_MASTER_ARTIFACT_KEY,
      payload: { draft: master },
    });

    await updateMarketResearchCursor({
      tenantId: user.tenantId,
      userId: user.userId,
      currentStep: 'sizing',
      currentScreen: 'report',
    });

    const bands = buildAssumptionSliderBands({
      scope: ctx.scope,
      dossier: ctx.dossier,
      primary: ctx.primary,
    });

    return NextResponse.json({ draft: master, artifact, assumptionBands: bands });
  }

  // lock
  if (ctx.phase3Locked) {
    return NextResponse.json({ artifact: ctx.phase3Artifact, locked: true });
  }

  const draftFromBody =
    typeof body === 'object' && body && 'draft' in body
      ? (body as { draft: unknown }).draft
      : ctx.phase3Payload?.draft;

  const master =
    draftFromBody != null
      ? phase3MasterSchema.parse({
          ...(draftFromBody as object),
          status: 'COMPLETED & LOCKED',
          lockedAt: new Date().toISOString(),
        })
      : assemblePhase3Master({
          scope: ctx.scope,
          dossier: ctx.dossier,
          primary: ctx.primary,
        });

  const parsed = phase3MasterSchema.safeParse(master);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Phase 3 master invalid', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const artifact = await lockArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: MARKET_RESEARCH_STAGE_ID,
    artifactKey: PHASE3_MASTER_ARTIFACT_KEY,
    payload: { draft: parsed.data, locked: parsed.data },
  });

  await projectPhase3MasterFacts({
    tenantId: user.tenantId,
    userId: user.userId,
    locked: parsed.data,
    status: 'committed',
    sourceVersion: artifact.version,
  });

  await setStageProgressStatus({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'market_research',
    status: 'complete',
    currentStep: 'sizing',
    currentScreen: 'report',
  });

  await setStageProgressStatus({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'validation',
    status: 'active',
    currentStep: null,
    currentScreen: 'explainer',
  });

  await updateMarketResearchCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'sizing',
    currentScreen: 'report',
  });

  return NextResponse.json({
    artifact,
    locked: true,
    payload: parsed.data,
    unlockValidation: true,
  });
}
