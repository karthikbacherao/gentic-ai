import {
  toMarketResearchArchetype,
  validationBudgetBandToUsd,
  type PrimaryMarketRegion,
  primaryMarketRegionSchema,
} from '@/lib/market/primary-market-region';
import {
  emptyResearchScopeDraft,
  type ResearchQuery,
  type ResearchScopeDraft,
} from '@/lib/market-research/artifacts/scope-schema';
import { resolveGeoSourcePack } from '@/lib/market-research/research/geo-sources';

export type Phase2HypothesisOption = {
  id: string;
  title: string;
  targetIcp?: string;
  estimatedAcvUsd?: number;
  statusQuo?: string;
  quantifiedPain?: string;
};

export type MarketResearchIngestInput = {
  phase1Ref?: string;
  phase2Ref?: string;
  ventureArchetype?: string;
  primaryMarketRegion?: string;
  runwayMonths?: number;
  validationBudgetBand?: string;
  acvFloorUsd?: number;
  buyerClassLabel?: string;
  industryLabel?: string;
  fmfGaps?: string[];
  hypotheses: Phase2HypothesisOption[];
};

function buildQueuedQueries(input: {
  vertical: string;
  buyer: string;
  regionLabel: string;
  quantSources: string[];
  qualSources: string[];
}): ResearchQuery[] {
  const quantTiers = ['t4', 't3', 't2'] as const;
  const qualTiers = ['t1', 't2', 't3'] as const;
  return [
    {
      id: 'q_macro',
      track: 'quantitative',
      module: 'macro_size_growth',
      queryText: `Current and 5-year projected market size/CAGR for ${input.vertical} serving ${input.buyer} in ${input.regionLabel}`,
      preferredSources: [...input.quantSources],
      tierPriority: [...quantTiers],
    },
    {
      id: 'q_accounts',
      track: 'quantitative',
      module: 'account_demographics',
      queryText: `How many companies match ${input.buyer} firmographics in ${input.regionLabel} for ${input.vertical}?`,
      preferredSources: [...input.quantSources],
      tierPriority: [...quantTiers],
    },
    {
      id: 'q_budget',
      track: 'quantitative',
      module: 'budget_pricing',
      queryText: `What do ${input.buyer} spend on incumbent software, labor, or outsourcing for ${input.vertical} workflows in ${input.regionLabel}?`,
      preferredSources: [...input.quantSources],
      tierPriority: [...quantTiers],
    },
    {
      id: 'q_predictions',
      track: 'qualitative',
      module: 'analyst_predictions',
      queryText: `Analyst predictions (2026–2030) reshaping ${input.buyer} priorities in ${input.vertical}`,
      preferredSources: [...input.qualSources],
      tierPriority: [...qualTiers],
    },
    {
      id: 'q_porter',
      track: 'qualitative',
      module: 'porters_five_forces',
      queryText: `Porter's Five Forces for ${input.vertical} tools sold to ${input.buyer}`,
      preferredSources: [...input.qualSources],
      tierPriority: [...qualTiers],
    },
    {
      id: 'q_competitive',
      track: 'qualitative',
      module: 'competitive_audit',
      queryText: `Top competitors and workaround failure modes for ${input.vertical} (${input.regionLabel}); G2/Capterra for JTBD pain only`,
      preferredSources: [...input.qualSources, 'G2', 'Capterra'],
      tierPriority: [...qualTiers],
    },
  ];
}

export function ingestMarketResearchScope(
  input: MarketResearchIngestInput,
): {
  draft: ResearchScopeDraft;
  phase1Ref: string;
  phase2Ref: string;
} {
  const regionParsed = primaryMarketRegionSchema.safeParse(input.primaryMarketRegion);
  const region: PrimaryMarketRegion = regionParsed.success ? regionParsed.data : 'GLOBAL';
  const pack = resolveGeoSourcePack(region);
  const hypotheses = input.hypotheses.filter((h) => h.id && h.title);
  const primary = hypotheses[0];
  const siblings = hypotheses.slice(1).map((h) => h.id);
  const validationBudgetUsd = validationBudgetBandToUsd(input.validationBudgetBand);
  const runwayMonths =
    input.runwayMonths && input.runwayMonths > 0 ? input.runwayMonths : 12;
  const targetAcv =
    primary?.estimatedAcvUsd && primary.estimatedAcvUsd > 0
      ? primary.estimatedAcvUsd
      : input.acvFloorUsd && input.acvFloorUsd > 0
        ? input.acvFloorUsd
        : 10000;
  const archetype = toMarketResearchArchetype(input.ventureArchetype);
  const minTam =
    archetype === 'venture_scale' ? 1_000_000_000 : archetype === 'side_hustle' ? 1_000_000 : 10_000_000;

  const vertical = input.industryLabel || 'B2B SaaS';
  const buyer = primary?.targetIcp || input.buyerClassLabel || 'target buyers';

  const draft: ResearchScopeDraft = {
    ...emptyResearchScopeDraft(),
    primaryHypothesisId: primary?.id,
    siblingHypothesisIds: siblings,
    ventureArchetype: archetype,
    minTamThresholdUsd: minTam,
    targetAcvFloorUsd: targetAcv,
    primaryMarketRegion: region,
    geography: {
      include: pack.geographyInclude,
      exclude: [],
    },
    geoSourcePackId: pack.id,
    buyerPersona: {
      title: primary?.targetIcp || input.buyerClassLabel || 'Decision maker',
      firmographics: input.buyerClassLabel,
    },
    runwayMonths,
    validationBudgetUsd,
    impliedCacCeilingUsd: Math.max(100, Math.round(validationBudgetUsd / 5)),
    statusQuoWorkarounds: primary?.statusQuo ? [primary.statusQuo] : [],
    painSeverityNotes: primary?.quantifiedPain,
    fmfGaps: input.fmfGaps || [],
    queuedQueries: buildQueuedQueries({
      vertical,
      buyer,
      regionLabel: pack.label,
      quantSources: pack.quantPreferredSources,
      qualSources: pack.qualPreferredSources,
    }),
    hypothesisOptions: hypotheses.map((h) => ({
      id: h.id,
      title: h.title,
      targetIcp: h.targetIcp,
      estimatedAcvUsd: h.estimatedAcvUsd,
    })),
    confirmed: false,
  };

  return {
    draft,
    phase1Ref: input.phase1Ref || 'phase_1_master',
    phase2Ref: input.phase2Ref || 'phase_2_master_memory',
  };
}
