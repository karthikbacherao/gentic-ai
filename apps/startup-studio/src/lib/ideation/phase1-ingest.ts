import type { BoundaryDraft, OpportunityGridSpec } from '@/lib/ideation/artifacts/boundary-schema';
import { resolveAcvFloor } from '@/lib/ideation/scoring/acv-floor';
import {
  primaryMarketRegionSchema,
  type PrimaryMarketRegion,
} from '@/lib/market/primary-market-region';

export type Phase1IngestSource = {
  phase1Ref?: string;
  searchBoundary?: string;
  buyerClass?: string;
  buyerClassLabel?: string;
  industryLabel?: string;
  valueVector?: string;
  ventureArchetype?: string;
  primaryMarketRegion?: PrimaryMarketRegion | string;
  allowedBusinessModels?: string[];
  disqualifiedPaths?: string[];
  maxBuildDays?: number;
  mitigationsAttached?: boolean;
  techStackWedge?: string[];
};

function resolvePrimaryMarketRegion(
  value: string | undefined,
): PrimaryMarketRegion | undefined {
  const parsed = primaryMarketRegionSchema.safeParse(value);
  return parsed.success ? parsed.data : undefined;
}

const DEFAULT_DISQUALIFIED = ['Consumer B2C Applications', 'Hardware-first products', 'Ad-supported low-ACV models'];

export function ingestBoundaryFromPhase1(source: Phase1IngestSource): {
  draft: BoundaryDraft;
  grid: OpportunityGridSpec;
  phase1Ref: string;
} {
  const buyerClass = source.buyerClass || 'mid_market';
  const grid: OpportunityGridSpec = {
    targetVertical: source.industryLabel || source.searchBoundary?.split('·')[0]?.trim() || 'B2B SaaS',
    targetBuyerClass: source.buyerClassLabel || buyerClass,
    acvFloorUsd: resolveAcvFloor(buyerClass),
    allowedModels:
      source.allowedBusinessModels?.length
        ? source.allowedBusinessModels
        : ['B2B SaaS', 'Workflow Automation Tools'],
    technicalStackWedge: source.techStackWedge || [],
    maxMvpBuildDays: source.maxBuildDays && source.maxBuildDays > 0 ? source.maxBuildDays : 45,
    disqualifiedCategories: [
      ...new Set([...(source.disqualifiedPaths || []), ...DEFAULT_DISQUALIFIED]),
    ],
    primaryValueVector: source.valueVector,
    ventureArchetype: source.ventureArchetype,
    primaryMarketRegion: resolvePrimaryMarketRegion(
      typeof source.primaryMarketRegion === 'string' ? source.primaryMarketRegion : undefined,
    ),
    mitigationsAttached: Boolean(source.mitigationsAttached),
  };

  return {
    draft: {
      opportunityGridSpec: grid,
      confirmed: false,
    },
    grid,
    phase1Ref: source.phase1Ref || 'phase_1_master',
  };
}

export function buildDiscoveryProbes(input: {
  vertical: string;
  buyer: string;
  frameworkLabel: string;
}): Array<{ id: string; prompt: string }> {
  /** Legacy fallback — prefer `buildFrameworkQuestionnaire` when frameworkId is known. */
  return [
    {
      id: 'probe_workflow',
      prompt: `In ${input.vertical}, what weekly workflow do ${input.buyer} teams still run in spreadsheets or email despite paid tools?`,
    },
    {
      id: 'probe_budget',
      prompt: `Where have you seen ${input.buyer} buyers spend agency / contractor money to paper over a broken internal process?`,
    },
    {
      id: 'probe_framework',
      prompt: `Using the ${input.frameworkLabel} lens, what painful workaround would surprise an outsider but feels “normal” to insiders?`,
    },
  ];
}
