import { getLatestArtifact } from '@/lib/founder-fit/artifacts/store';
import { getFact } from '@/lib/workspace-memory/facts';
import {
  PHASE5_MASTER_ARTIFACT_KEY,
  type Phase5Master,
} from '@/lib/hypothesis/artifacts/phase5-master-schema';
import { loadPhase4Ingest, type Phase4IngestPack } from '@/lib/hypothesis/ingest/phase4-ingest';

export type Phase15IngestPack = Phase4IngestPack & {
  phase5Locked: boolean;
  hypothesisPathwayId?: string;
  businessPathwayId?: string;
  xyzNarrative?: string;
  primaryVariantId?: string;
  top3Rats: Array<{ id: string; statement: string; instrument: string; category: string }>;
  industryHint?: string;
  geoHint?: string;
};

function unwrapPhase5(payload: unknown): Phase5Master | null {
  if (!payload || typeof payload !== 'object') return null;
  const p = payload as { locked?: Phase5Master } & Partial<Phase5Master>;
  if (p.locked?.status === 'COMPLETED & LOCKED') return p.locked;
  if (p.status === 'COMPLETED & LOCKED') return p as Phase5Master;
  return null;
}

export async function loadPhase15Ingest(
  tenantId: string,
  userId: string,
): Promise<Phase15IngestPack> {
  const [phase4, phase5Art, industryFact, geoFact] = await Promise.all([
    loadPhase4Ingest(tenantId, userId),
    getLatestArtifact({
      tenantId,
      userId,
      artifactKey: PHASE5_MASTER_ARTIFACT_KEY,
    }),
    getFact(tenantId, userId, 'market.industry'),
    getFact(tenantId, userId, 'market.geo'),
  ]);

  const master =
    phase5Art?.status === 'locked' ? unwrapPhase5(phase5Art.payload) : null;

  const top3Rats =
    master?.assumptions
      .filter((a) => master.top3AssumptionIds.includes(a.id))
      .map((a) => ({
        id: a.id,
        statement: a.statement,
        instrument: a.suggestedPhase6Instrument,
        category: a.category,
      })) || [];

  return {
    ...phase4,
    phase5Locked: Boolean(master),
    hypothesisPathwayId: master?.selectedPathways.hypothesisPathwayId,
    businessPathwayId: master?.selectedPathways.businessPathwayId,
    xyzNarrative: master?.phase6Handoff.xyz?.xyzPrediction.narrativeMarkdown,
    primaryVariantId: master?.phase6Handoff.primaryVariantId,
    top3Rats,
    industryHint:
      (typeof industryFact?.value === 'string' && industryFact.value) ||
      phase4.beachheads[0]?.name ||
      'Primary vertical from Phase 3–4',
    geoHint:
      (typeof geoFact?.value === 'string' && geoFact.value) || 'Global tech hubs',
  };
}
