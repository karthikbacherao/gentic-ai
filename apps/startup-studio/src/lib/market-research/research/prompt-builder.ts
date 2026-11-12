import { PRIMARY_MARKET_REGION_LABELS } from '@/lib/market/primary-market-region';
import type { ResearchScopeLocked } from '@/lib/market-research/artifacts/scope-schema';
import { resolveGeoSourcePack } from '@/lib/market-research/research/geo-sources';

const SYSTEM_DIRECTIVE = `
SYSTEM DIRECTIVE: MARKET RESEARCH & SIZING AGENT
1. SCOPE LOCK: Stay within the ICP, geography, and ACV in the Research Scope Brief below.
2. QUANT SOURCE ORDER: Prefer open regional registries and Tier 3 databases for numbers.
   Do NOT prioritize Gartner/Forrester/IDC for TAM/SAM figures.
3. QUAL SOURCE ORDER: Use Tier 1–2 for analyst predictions and strategic assumptions.
4. NO BRITTLE site: OPERATORS: Prefer natural queries naming the institution/dataset.
5. CITATION GROUNDING: Only cite URLs that appear in your research. Never invent URLs or numbers.
6. SENTIMENT QUARANTINE: G2/Reddit/Capterra → JTBD pain clusters only; never sizing math.
7. FORWARD-LOOKING EXTRACTION: baseline value, forecast value, CAGR %, analyst predictions.
8. PAYWALL HONESTY: If exact $ is hidden, mark the variable INSUFFICIENT_PUBLIC_DATA.
9. NEVER OUTPUT a confidence percentage — the host system computes confidence.
`.trim();

export function buildMarketResearchBrief(scope: ResearchScopeLocked): string {
  const pack = resolveGeoSourcePack(scope.primaryMarketRegion);
  const regionLabel = PRIMARY_MARKET_REGION_LABELS[scope.primaryMarketRegion];
  const queries = scope.queuedQueries
    .map(
      (q, i) =>
        `${i + 1}) [${q.track}/${q.module}] ${q.queryText}\n   Prefer: ${q.preferredSources.join(', ') || 'n/a'}\n   Tier order: ${q.tierPriority.join(' → ')}`,
    )
    .join('\n');

  return [
    SYSTEM_DIRECTIVE,
    '',
    '## Research Scope Brief (locked)',
    `- Primary hypothesis: ${scope.primaryHypothesisId}`,
    `- Venture archetype: ${scope.ventureArchetype}`,
    `- Primary market: ${regionLabel} (${scope.primaryMarketRegion})`,
    `- Geo pack: ${scope.geoSourcePackId}`,
    `- Geography include: ${scope.geography.include.join(', ')}`,
    `- Target ACV (USD): $${scope.targetAcvFloorUsd}`,
    `- Min TAM threshold (USD): $${scope.minTamThresholdUsd}`,
    `- Buyer: ${scope.buyerPersona.title}${scope.buyerPersona.department ? ` / ${scope.buyerPersona.department}` : ''}`,
    `- Runway months: ${scope.runwayMonths}`,
    `- Validation budget midpoint (USD): $${scope.validationBudgetUsd}`,
    `- Status quo: ${(scope.statusQuoWorkarounds || []).join('; ') || 'n/a'}`,
    `- Pain notes: ${scope.painSeverityNotes || 'n/a'}`,
    '',
    '## Quant preferred sources',
    pack.quantPreferredSources.map((s) => `- ${s}`).join('\n'),
    '',
    '## Qual preferred sources',
    pack.qualPreferredSources.map((s) => `- ${s}`).join('\n'),
    '',
    '## Queued modules',
    queries,
    '',
    '## Required report sections',
    '1. Executive summary',
    '2. Macro market size & 2026–2031 CAGR (with citations)',
    '3. Target account demographics by company size',
    '4. Budget & pricing benchmarks / status-quo cost',
    '5. Analyst predictions (3–5)',
    "6. Porter's Five Forces scores 1–5 with evidence",
    '7. Competitive landscape + JTBD pain clusters (sentiment sources labeled)',
    '8. Explicit INSUFFICIENT_PUBLIC_DATA flags where numbers are missing',
  ].join('\n');
}
