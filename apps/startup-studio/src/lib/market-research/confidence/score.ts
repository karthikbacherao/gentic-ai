import type {
  DataConfidence,
  DossierDraft,
} from '@/lib/market-research/artifacts/dossier-schema';
import type { MarketCitation } from '@/lib/market-research/artifacts/citation-schema';
import type { PrimaryMarketRegion } from '@/lib/market/primary-market-region';

export const SIZING_CRITICAL_KEYS = [
  'macro_baseline',
  'macro_cagr',
  'total_accounts',
  'reachable_accounts',
  'incumbent_acv',
  'status_quo_cost',
] as const;

export type SizingCriticalKey = (typeof SIZING_CRITICAL_KEYS)[number];

const CRITICAL_WEIGHTS: Record<SizingCriticalKey, number> = {
  macro_baseline: 0.18,
  macro_cagr: 0.12,
  total_accounts: 0.25,
  reachable_accounts: 0.15,
  incumbent_acv: 0.15,
  status_quo_cost: 0.15,
};

function tierWeight(tier: MarketCitation['tier'] | undefined, grounded: boolean): number {
  if (!grounded) return 0;
  switch (tier) {
    case 't4':
      return 1;
    case 't3':
      return 0.85;
    case 't2':
      return 0.7;
    case 't1':
      return 0.55;
    default:
      return 0;
  }
}

function recencyFactor(year: number | undefined): number {
  if (!year) return 0.6;
  const current = new Date().getFullYear();
  const age = current - year;
  if (age <= 2) return 1;
  if (age <= 5) return 0.8;
  return 0.55;
}

function bestSizingCitation(citations: MarketCitation[] | undefined): MarketCitation | null {
  const sizing = (citations || []).filter(
    (c) => c.usage !== 'sentiment_only' && c.grounded && c.url,
  );
  if (!sizing.length) return null;
  return [...sizing].sort(
    (a, b) => tierWeight(b.tier, true) - tierWeight(a.tier, true),
  )[0];
}

function scoreVariable(input: {
  key: SizingCriticalKey;
  present: boolean;
  citations?: MarketCitation[];
  icpMatchPrecision: number;
}): DataConfidence {
  if (!input.present) {
    return {
      variableKey: input.key,
      scorePct: 0,
      status: 'INSUFFICIENT_PUBLIC_DATA',
      factors: {
        sourceTierWeight: 0,
        recencyFactor: 0,
        icpMatchPrecision: input.icpMatchPrecision,
      },
      notes: 'Missing numeric value',
    };
  }
  const cite = bestSizingCitation(input.citations);
  const sourceTierWeight = tierWeight(cite?.tier, Boolean(cite?.grounded));
  const recency = recencyFactor(cite?.year);
  if (sourceTierWeight <= 0) {
    return {
      variableKey: input.key,
      scorePct: 0,
      status: 'INSUFFICIENT_PUBLIC_DATA',
      factors: {
        sourceTierWeight: 0,
        recencyFactor: recency,
        icpMatchPrecision: input.icpMatchPrecision,
      },
      notes: 'No grounded sizing citation',
    };
  }
  const scorePct = Math.round(100 * sourceTierWeight * recency * input.icpMatchPrecision);
  return {
    variableKey: input.key,
    scorePct,
    status: scorePct >= 70 ? 'ok' : 'low_confidence',
    factors: {
      sourceTierWeight,
      recencyFactor: recency,
      icpMatchPrecision: input.icpMatchPrecision,
    },
  };
}

export function scoreDossierConfidence(
  dossier: DossierDraft,
  context: {
    primaryMarketRegion: PrimaryMarketRegion;
    targetAcvUsd: number;
  },
): {
  variableConfidence: DataConfidence[];
  overallConfidencePct: number;
  belowThreshold: boolean;
  insufficientKeys: string[];
} {
  const icpMatch =
    context.primaryMarketRegion === 'GLOBAL' || context.primaryMarketRegion === 'OTHER'
      ? 0.7
      : 1;

  const q = dossier.quantitative;
  const rows: DataConfidence[] = [
    scoreVariable({
      key: 'macro_baseline',
      present: q?.macroSize?.baselineValueUsd != null,
      citations: q?.macroSize?.citations,
      icpMatchPrecision: icpMatch,
    }),
    scoreVariable({
      key: 'macro_cagr',
      present: q?.macroSize?.cagrPct != null,
      citations: q?.macroSize?.citations,
      icpMatchPrecision: icpMatch,
    }),
    scoreVariable({
      key: 'total_accounts',
      present: q?.accountDemographics?.totalAccounts != null,
      citations: q?.accountDemographics?.citations,
      icpMatchPrecision: icpMatch,
    }),
    scoreVariable({
      key: 'reachable_accounts',
      present: (q?.accountDemographics?.byCompanySize || []).length > 0,
      citations: q?.accountDemographics?.citations,
      icpMatchPrecision: icpMatch,
    }),
    scoreVariable({
      key: 'incumbent_acv',
      present: q?.budgetPricing?.incumbentAcvUsd != null,
      citations: q?.budgetPricing?.citations,
      icpMatchPrecision: context.targetAcvUsd > 0 ? icpMatch : 0.45,
    }),
    scoreVariable({
      key: 'status_quo_cost',
      present: q?.budgetPricing?.statusQuoAnnualCostUsd != null,
      citations: q?.budgetPricing?.citations,
      icpMatchPrecision: icpMatch,
    }),
  ];

  let weightSum = 0;
  let scoreSum = 0;
  for (const row of rows) {
    const w = CRITICAL_WEIGHTS[row.variableKey as SizingCriticalKey] || 0;
    weightSum += w;
    scoreSum += w * row.scorePct;
  }
  const overallConfidencePct = weightSum > 0 ? Math.round(scoreSum / weightSum) : 0;
  const insufficientKeys = rows
    .filter((r) => r.status === 'INSUFFICIENT_PUBLIC_DATA' || r.scorePct < 70)
    .map((r) => r.variableKey);

  return {
    variableConfidence: rows,
    overallConfidencePct,
    belowThreshold: overallConfidencePct < 70,
    insufficientKeys,
  };
}
