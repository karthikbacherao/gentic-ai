import { NextRequest, NextResponse } from 'next/server';
import { getLatestArtifact, upsertDraftArtifact } from '@/lib/founder-fit/artifacts/store';
import { updateMarketResearchCursor } from '@/lib/founder-fit/progress';
import {
  DOSSIER_ARTIFACT_KEY,
  dossierDraftSchema,
  emptyDossierDraft,
  type DossierDraft,
} from '@/lib/market-research/artifacts/dossier-schema';
import { MARKET_RESEARCH_STAGE_ID, SCOPE_ARTIFACT_KEY } from '@/lib/market-research/artifacts/keys';
import {
  researchScopeLockedSchema,
  type ResearchScopeLocked,
} from '@/lib/market-research/artifacts/scope-schema';
import {
  prereqJson,
  requireSecondaryWritable,
} from '@/lib/market-research/prerequisites';
import { startMarketResearchSuite } from '@/lib/market-research/research/run-suite';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function lockedScopeFromArtifact(
  artifact: Awaited<ReturnType<typeof getLatestArtifact>>,
): ResearchScopeLocked | null {
  if (!artifact || artifact.status !== 'locked') return null;
  const payload = artifact.payload as { locked?: unknown };
  const parsed = researchScopeLockedSchema.safeParse(payload?.locked);
  return parsed.success ? parsed.data : null;
}

export async function POST(request: NextRequest) {
  const gate = await requireSecondaryWritable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const depth =
    typeof body === 'object' &&
    body &&
    'depth' in body &&
    ((body as { depth?: unknown }).depth === 'standard' ||
      (body as { depth?: unknown }).depth === 'deep')
      ? ((body as { depth: 'standard' | 'deep' }).depth)
      : 'deep';

  const scopeArtifact = await getLatestArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    artifactKey: SCOPE_ARTIFACT_KEY,
  });
  const scope = lockedScopeFromArtifact(scopeArtifact);
  if (!scope) {
    return NextResponse.json({ error: 'Locked research scope required' }, { status: 403 });
  }

  const started = await startMarketResearchSuite({
    tenantId: user.tenantId,
    userId: user.userId,
    scope,
    depth,
  });

  const existing = await getLatestArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    artifactKey: DOSSIER_ARTIFACT_KEY,
  });
  const priorPayload = existing?.payload as { draft?: DossierDraft } | undefined;
  const priorDraft = dossierDraftSchema.safeParse(priorPayload?.draft || priorPayload || {});
  const baseDraft = priorDraft.success ? priorDraft.data : emptyDossierDraft();

  const nextDraft: DossierDraft = started.dossier
    ? {
        ...started.dossier,
        researchJobIds: [
          ...new Set([...(baseDraft.researchJobIds || []), started.jobId]),
        ],
      }
    : {
        ...baseDraft,
        researchJobIds: [
          ...new Set([...(baseDraft.researchJobIds || []), started.jobId]),
        ],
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
    dossier: nextDraft,
    artifact,
  });
}
