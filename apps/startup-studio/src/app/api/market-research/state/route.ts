import { NextResponse } from 'next/server';
import { getLatestArtifact } from '@/lib/founder-fit/artifacts/store';
import { getFounderStageProgress } from '@/lib/founder-fit/progress';
import {
  DOSSIER_ARTIFACT_KEY,
  emptyDossierDraft,
} from '@/lib/market-research/artifacts/dossier-schema';
import {
  PHASE3_MASTER_ARTIFACT_KEY,
} from '@/lib/market-research/artifacts/phase3-master-schema';
import {
  PRIMARY_LOG_ARTIFACT_KEY,
  emptyPrimaryLogDraft,
} from '@/lib/market-research/artifacts/primary-log-schema';
import {
  SCOPE_ARTIFACT_KEY,
  emptyResearchScopeDraft,
} from '@/lib/market-research/artifacts/scope-schema';
import { loadMarketResearchIngest } from '@/lib/market-research/load-context';
import {
  prereqJson,
  requireMarketResearchUnlocked,
} from '@/lib/market-research/prerequisites';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function draftFromArtifact<T>(
  artifact: Awaited<ReturnType<typeof getLatestArtifact>>,
  fallback: T,
): { draft: T; locked: boolean; payload: unknown } {
  if (!artifact) return { draft: fallback, locked: false, payload: null };
  const payload = artifact.payload as { draft?: T; locked?: unknown } | T;
  const draft =
    payload && typeof payload === 'object' && 'draft' in payload && payload.draft
      ? ({ ...fallback, ...(payload.draft as object) } as T)
      : ({ ...fallback, ...(payload as object) } as T);
  return { draft, locked: artifact.status === 'locked', payload: artifact.payload };
}

export async function GET() {
  const gate = await requireMarketResearchUnlocked();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const progress = await getFounderStageProgress(user.tenantId, user.userId);
  const marketResearch = progress.find((row) => row.stageId === 'market_research');
  const context = await loadMarketResearchIngest(user.tenantId, user.userId);

  const [scope, dossier, primaryLog, phase3] = await Promise.all([
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: SCOPE_ARTIFACT_KEY,
    }),
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: DOSSIER_ARTIFACT_KEY,
    }),
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: PRIMARY_LOG_ARTIFACT_KEY,
    }),
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: PHASE3_MASTER_ARTIFACT_KEY,
    }),
  ]);

  const scopeState = draftFromArtifact(scope, emptyResearchScopeDraft());
  if (!scope && !scopeState.locked) {
    scopeState.draft = context.ingested.draft;
  }

  return NextResponse.json({
    marketResearch: {
      status: marketResearch?.status,
      currentStep: marketResearch?.currentStep,
      currentScreen: marketResearch?.currentScreen,
    },
    scope: scopeState,
    dossier: draftFromArtifact(dossier, emptyDossierDraft()),
    sufficiency: draftFromArtifact(primaryLog, emptyPrimaryLogDraft()),
    sizing: {
      draft: null,
      locked: phase3?.status === 'locked',
      payload: phase3?.payload || null,
    },
    ingestMeta: {
      phase1Ref: context.ingested.phase1Ref,
      phase2Ref: context.ingested.phase2Ref,
      hypothesisCount: context.hypotheses.length,
    },
  });
}
