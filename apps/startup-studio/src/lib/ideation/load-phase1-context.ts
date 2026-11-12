import { getLatestArtifact } from '@/lib/founder-fit/artifacts/store';
import { STAGE1_ARTIFACT_KEY } from '@/lib/founder-fit/artifacts/stage1-schema';
import { STAGE2_ARTIFACT_KEY } from '@/lib/founder-fit/artifacts/stage2-schema';
import { STAGE3_ARTIFACT_KEY } from '@/lib/founder-fit/artifacts/stage3-schema';
import {
  PHASE1_MASTER_ARTIFACT_KEY,
  STAGE4_ARTIFACT_KEY,
} from '@/lib/founder-fit/artifacts/stage4-schema';
import { fmfDomainOptions } from '@/cms/founder-fit';
import type { Phase1IngestSource } from '@/lib/ideation/phase1-ingest';
import { scoreArchetype } from '@/lib/founder-fit/scoring/archetype';
import { scoreCompetencies } from '@/lib/founder-fit/scoring/competency';

function labelOf(group: keyof typeof fmfDomainOptions, value: string | undefined) {
  if (!value) return undefined;
  return fmfDomainOptions[group].find((row) => row.value === value)?.label || value;
}

export async function loadPhase1Context(tenantId: string, userId: string) {
  const [phase1, stage1, stage2, stage3, stage4] = await Promise.all([
    getLatestArtifact({ tenantId, userId, artifactKey: PHASE1_MASTER_ARTIFACT_KEY }),
    getLatestArtifact({ tenantId, userId, artifactKey: STAGE1_ARTIFACT_KEY }),
    getLatestArtifact({ tenantId, userId, artifactKey: STAGE2_ARTIFACT_KEY }),
    getLatestArtifact({ tenantId, userId, artifactKey: STAGE3_ARTIFACT_KEY }),
    getLatestArtifact({ tenantId, userId, artifactKey: STAGE4_ARTIFACT_KEY }),
  ]);

  const masterPayload = phase1?.payload as {
    master?: {
      gate?: string;
      unlockIdeation?: boolean;
      phase2?: {
        searchBoundary?: string;
        allowedBusinessModels?: string[];
        disqualifiedPaths?: string[];
        maxBuildDays?: number;
        mitigationsAttached?: boolean;
      };
    };
    draft?: unknown;
  } | null;

  const stage1Draft = (stage1?.payload as { draft?: Record<string, unknown> } | null)?.draft
    || (stage1?.payload as Record<string, unknown> | null);
  const stage2Draft = (stage2?.payload as { draft?: Record<string, unknown> } | null)?.draft
    || (stage2?.payload as Record<string, unknown> | null);
  const stage3Draft = (stage3?.payload as { draft?: Record<string, unknown> } | null)?.draft
    || (stage3?.payload as Record<string, unknown> | null);
  const stage4Draft = (stage4?.payload as { draft?: { anchors?: Record<string, string> } } | null)?.draft
    || (stage4?.payload as { anchors?: Record<string, string> } | null);

  const anchors = stage4Draft?.anchors || {};
  const master = masterPayload?.master;

  let primaryArchetype: string | undefined;
  let competencyGaps: string[] = [];
  try {
    if (stage2Draft) {
      primaryArchetype = scoreArchetype(stage2Draft as never).primary;
    }
  } catch {
    /* ignore incomplete */
  }
  try {
    if (stage3Draft && stage1Draft) {
      competencyGaps = scoreCompetencies({
        draft: stage3Draft as never,
        stage1: stage1Draft as never,
      }).classified.gaps;
    }
  } catch {
    /* ignore incomplete */
  }

  const ingest: Phase1IngestSource = {
    phase1Ref: PHASE1_MASTER_ARTIFACT_KEY,
    searchBoundary: master?.phase2?.searchBoundary,
    buyerClass: anchors.buyerClass,
    buyerClassLabel: labelOf('buyerClass', anchors.buyerClass),
    industryLabel: labelOf('broadIndustry', anchors.broadIndustry),
    valueVector: labelOf('primaryValueVector', anchors.primaryValueVector),
    ventureArchetype:
      typeof stage1Draft?.governance === 'object' && stage1Draft.governance
        ? String((stage1Draft.governance as { ventureArchetype?: string }).ventureArchetype || '')
        : undefined,
    primaryMarketRegion:
      typeof stage1Draft?.baselines === 'object' && stage1Draft.baselines
        ? String(
            (stage1Draft.baselines as { primaryMarketRegion?: string }).primaryMarketRegion || '',
          ) || undefined
        : undefined,
    allowedBusinessModels: master?.phase2?.allowedBusinessModels,
    disqualifiedPaths: master?.phase2?.disqualifiedPaths,
    maxBuildDays: master?.phase2?.maxBuildDays,
    mitigationsAttached: master?.phase2?.mitigationsAttached,
    techStackWedge: [],
  };

  return {
    phase1Artifact: phase1,
    master,
    ingest,
    primaryArchetype,
    competencyGaps,
    gate: master?.gate,
    anchors,
  };
}
