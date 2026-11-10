import type { Stage1ProfileDraft } from '@/lib/founder-fit/artifacts/stage1-schema';
import type { CompetencyId } from '@/lib/founder-fit/artifacts/stage3-schema';
import { COMPETENCY_IDS } from '@/lib/founder-fit/artifacts/stage3-schema';

export type ResumeSignals = Record<CompetencyId, number>;

const SUPERPOWER_BOOST: Record<string, Partial<ResumeSignals>> = {
  full_stack_ai: { tech: 1.5, product_ux: 0.5 },
  enterprise_sales: { gtm: 1.5, capital: 0.5 },
  product_ux: { product_ux: 1.5, tech: 0.5 },
  domain_ops: { domain: 1.5, ops: 0.75 },
};

function clamp15(n: number): number {
  return Math.min(5, Math.max(1, Number(n.toFixed(2))));
}

function textHit(text: string | undefined | null, patterns: RegExp[]): number {
  if (!text) return 0;
  let hits = 0;
  for (const pattern of patterns) {
    if (pattern.test(text)) hits += 1;
  }
  return Math.min(2, hits);
}

/**
 * Heuristic resume/profile signals on a 1–5 scale from Stage 1 mirror + baselines.
 * Missing evidence stays near the midpoint (3) so parse failure never tanks scores.
 */
export function deriveResumeSignals(stage1: Stage1ProfileDraft): ResumeSignals {
  const base: ResumeSignals = {
    tech: 3,
    gtm: 3,
    domain: 3,
    product_ux: 3,
    ops: 3,
    capital: 3,
  };

  const mirror = stage1.mirror || {};
  const baselines = stage1.baselines || {};
  const blob = [
    mirror.domainTenure,
    mirror.techStack,
    mirror.distribution,
    baselines.executionHistory,
  ]
    .filter(Boolean)
    .join(' ');

  base.tech += textHit(blob, [/next\.?js|react|python|ai|ml|api|infra|typescript/i]);
  base.gtm += textHit(blob, [/sales|outbound|pipeline|arr|gtm|growth|quota/i]);
  base.domain += textHit(blob, [/domain|industry|compliance|regulated|vertical|ops/i]);
  base.product_ux += textHit(blob, [/ux|ui|design|prototype|workflow|figma/i]);
  base.ops += textHit(blob, [/ops|delivery|sla|process|runbook|on-call/i]);
  base.capital += textHit(blob, [/fundrais|seed|series|investor|unit.?econ|runway/i]);

  const boost = SUPERPOWER_BOOST[baselines.functionalSuperpower || ''] || {};
  for (const id of COMPETENCY_IDS) {
    base[id] += boost[id] || 0;
  }

  if (baselines.warmNetworkBand === '11_25' || baselines.warmNetworkBand === '25_plus') {
    base.gtm += 0.5;
  }
  if ((baselines.runwayMonths ?? 0) >= 12) {
    base.capital += 0.4;
  }
  if (baselines.commitmentLevel === 'full_time') {
    base.ops += 0.3;
  }

  const result = {} as ResumeSignals;
  for (const id of COMPETENCY_IDS) {
    result[id] = clamp15(base[id]);
  }
  return result;
}
