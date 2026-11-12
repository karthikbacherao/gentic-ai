import { getLatestArtifact } from '@/lib/founder-fit/artifacts/store';
import { STAGE1_ARTIFACT_KEY } from '@/lib/founder-fit/artifacts/stage1-schema';
import { PHASE1_MASTER_ARTIFACT_KEY } from '@/lib/founder-fit/artifacts/stage4-schema';
import { BOUNDARY_ARTIFACT_KEY } from '@/lib/ideation/artifacts/boundary-schema';
import { PHASE2_MASTER_ARTIFACT_KEY } from '@/lib/ideation/artifacts/phase2-master-schema';
import { loadPhase1Context } from '@/lib/ideation/load-phase1-context';
import {
  ingestMarketResearchScope,
  type Phase2HypothesisOption,
} from '@/lib/market-research/ingest/phase1-phase2-ingest';

export async function loadMarketResearchIngest(tenantId: string, userId: string) {
  const phase1 = await loadPhase1Context(tenantId, userId);
  const [stage1, boundary, phase2] = await Promise.all([
    getLatestArtifact({ tenantId, userId, artifactKey: STAGE1_ARTIFACT_KEY }),
    getLatestArtifact({ tenantId, userId, artifactKey: BOUNDARY_ARTIFACT_KEY }),
    getLatestArtifact({ tenantId, userId, artifactKey: PHASE2_MASTER_ARTIFACT_KEY }),
  ]);

  const stage1Draft = (stage1?.payload as { draft?: Record<string, unknown> } | null)?.draft
    || (stage1?.payload as Record<string, unknown> | null);
  const baselines =
    typeof stage1Draft?.baselines === 'object' && stage1Draft.baselines
      ? (stage1Draft.baselines as Record<string, unknown>)
      : {};

  const boundaryLocked = (boundary?.payload as {
    locked?: { opportunityGridSpec?: { acvFloorUsd?: number; primaryMarketRegion?: string } };
  } | null)?.locked;
  const grid = boundaryLocked?.opportunityGridSpec;

  const phase2Locked = (phase2?.payload as {
    locked?: {
      finalProblemHypotheses?: Array<{
        hypothesisId?: string;
        title?: string;
        targetIcp?: string;
        estimatedAcvUsd?: number;
        statusQuo?: string;
        quantifiedPain?: string;
      }>;
    };
  } | null)?.locked;

  const hypotheses: Phase2HypothesisOption[] = (phase2Locked?.finalProblemHypotheses || [])
    .filter((h) => h.hypothesisId && h.title)
    .map((h) => ({
      id: String(h.hypothesisId),
      title: String(h.title),
      targetIcp: h.targetIcp,
      estimatedAcvUsd: h.estimatedAcvUsd,
      statusQuo: h.statusQuo,
      quantifiedPain: h.quantifiedPain,
    }));

  const ingested = ingestMarketResearchScope({
    phase1Ref: PHASE1_MASTER_ARTIFACT_KEY,
    phase2Ref: PHASE2_MASTER_ARTIFACT_KEY,
    ventureArchetype: phase1.ingest.ventureArchetype,
    primaryMarketRegion:
      (typeof baselines.primaryMarketRegion === 'string'
        ? baselines.primaryMarketRegion
        : undefined) ||
      grid?.primaryMarketRegion ||
      phase1.ingest.primaryMarketRegion,
    runwayMonths:
      typeof baselines.runwayMonths === 'number' ? baselines.runwayMonths : undefined,
    validationBudgetBand:
      typeof baselines.validationBudget === 'string' ? baselines.validationBudget : undefined,
    acvFloorUsd: grid?.acvFloorUsd,
    buyerClassLabel: phase1.ingest.buyerClassLabel,
    industryLabel: phase1.ingest.industryLabel,
    fmfGaps: phase1.competencyGaps,
    hypotheses,
  });

  return {
    phase1,
    phase2Artifact: phase2,
    ingested,
    hypotheses,
  };
}
