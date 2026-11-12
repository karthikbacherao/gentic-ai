import { NextRequest, NextResponse } from 'next/server';
import { getLatestArtifact, upsertDraftArtifact } from '@/lib/founder-fit/artifacts/store';
import {
  DOSSIER_ARTIFACT_KEY,
  dossierDraftSchema,
  emptyDossierDraft,
  type DossierDraft,
} from '@/lib/market-research/artifacts/dossier-schema';
import { MARKET_RESEARCH_STAGE_ID } from '@/lib/market-research/artifacts/keys';
import {
  prereqJson,
  requireMarketResearchUnlocked,
} from '@/lib/market-research/prerequisites';
import { getResearchJob } from '@/lib/ideation/research/job-store';
import { refreshMarketResearchJob } from '@/lib/market-research/research/run-suite';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

type Ctx = { params: Promise<{ jobId: string }> };

export async function GET(request: NextRequest, context: Ctx) {
  const gate = await requireMarketResearchUnlocked();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;
  const { jobId } = await context.params;
  const forceExtract = request.nextUrl.searchParams.get('reextract') === '1';

  const refreshed = await refreshMarketResearchJob({
    tenantId: user.tenantId,
    userId: user.userId,
    jobId,
    forceExtract,
  });

  let draft: DossierDraft | null = refreshed.dossier;
  if (refreshed.dossier) {
    const existing = await getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: DOSSIER_ARTIFACT_KEY,
    });
    const priorPayload = existing?.payload as { draft?: DossierDraft } | undefined;
    const prior = dossierDraftSchema.safeParse(priorPayload?.draft || priorPayload || {});
    const base = prior.success ? prior.data : emptyDossierDraft();
    draft = {
      ...refreshed.dossier,
      researchJobIds: [...new Set([...(base.researchJobIds || []), jobId])],
    };
    await upsertDraftArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      stageId: MARKET_RESEARCH_STAGE_ID,
      artifactKey: DOSSIER_ARTIFACT_KEY,
      payload: { draft },
    });
  }

  return NextResponse.json({
    job: refreshed.job,
    dossier: draft,
  });
}

export async function POST(_request: NextRequest, context: Ctx) {
  const gate = await requireMarketResearchUnlocked();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;
  const { jobId } = await context.params;

  const job = await getResearchJob({
    tenantId: user.tenantId,
    userId: user.userId,
    jobId,
  });
  if (!job) return NextResponse.json({ error: 'Job not found' }, { status: 404 });
  return NextResponse.json({ job });
}
