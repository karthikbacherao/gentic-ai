import type { Stage1ProfileDraft } from '@/lib/founder-fit/artifacts/stage1-schema';
import type { Stage3CapabilityComplete } from '@/lib/founder-fit/artifacts/stage3-schema';
import { inferDomainTenureYears } from '@/lib/founder-fit/probes/rule-engine';
import { scoreCompetencies } from './competency';

export type NfxBand = 1 | 3 | 5;

export type NfxScore = {
  domainExpertise: NfxBand;
  networkWedge: NfxBand;
  techAdvantage: NfxBand;
  resiliencePassion: NfxBand;
  /** Weighted 1–5 composite. */
  composite: number;
  /** (composite / 5) * 100 */
  fmfPercent: number;
};

const WEIGHTS = {
  domainExpertise: 0.3,
  networkWedge: 0.25,
  techAdvantage: 0.25,
  resiliencePassion: 0.2,
} as const;

function bandFromScore(score: number): NfxBand {
  if (score >= 4) return 5;
  if (score >= 2.5) return 3;
  return 1;
}

function warmBandScore(band?: string | null): number {
  switch (band) {
    case '25_plus':
      return 5;
    case '11_25':
      return 4;
    case '3_10':
      return 3;
    case '0_2':
      return 1.5;
    default:
      return 2;
  }
}

/**
 * NFX 4-vector scorer. Band scores are 1 / 3 / 5 per product matrix.
 */
export function scoreNfx(input: {
  stage1: Stage1ProfileDraft;
  stage3: Stage3CapabilityComplete;
}): NfxScore {
  const tenure = inferDomainTenureYears(input.stage1.mirror?.domainTenure) ?? 0;
  const competency = scoreCompetencies({ draft: input.stage3, stage1: input.stage1 });
  const domainVerified = competency.rows.find((r) => r.id === 'domain')?.verified ?? 5;
  const gtmVerified = competency.rows.find((r) => r.id === 'gtm')?.verified ?? 5;
  const techVerified = competency.rows.find((r) => r.id === 'tech')?.verified ?? 5;

  const domainRaw =
    (tenure >= 8 ? 5 : tenure >= 5 ? 4 : tenure >= 2 ? 3 : 2) * 0.5 +
    (domainVerified / 2) * 0.5;
  const networkRaw =
    warmBandScore(input.stage1.baselines?.warmNetworkBand) * 0.55 +
    (gtmVerified / 2) * 0.45;

  const techBoost =
    input.stage1.baselines?.functionalSuperpower === 'full_stack_ai' ||
    input.stage1.baselines?.functionalSuperpower === 'product_ux'
      ? 1
      : 0;
  const techRaw = (techVerified / 2) * 0.75 + techBoost * 0.25 + 1.5;

  const commitment =
    input.stage1.baselines?.commitmentLevel === 'full_time'
      ? 5
      : input.stage1.baselines?.commitmentLevel === 'part_time'
        ? 3
        : 2;
  const ikigaiLen =
    (input.stage3.ikigai.zeroCapitalProblem?.length || 0) +
    (input.stage3.ikigai.zeroIncomeResilience?.length || 0) +
    (input.stage3.ikigai.effortlessWork?.length || 0);
  const passion = ikigaiLen > 240 ? 5 : ikigaiLen > 120 ? 3.5 : 2;
  const resilienceRaw = commitment * 0.55 + passion * 0.45;

  const domainExpertise = bandFromScore(domainRaw);
  const networkWedge = bandFromScore(networkRaw);
  const techAdvantage = bandFromScore(techRaw);
  const resiliencePassion = bandFromScore(resilienceRaw);

  const composite = Number(
    (
      domainExpertise * WEIGHTS.domainExpertise +
      networkWedge * WEIGHTS.networkWedge +
      techAdvantage * WEIGHTS.techAdvantage +
      resiliencePassion * WEIGHTS.resiliencePassion
    ).toFixed(3),
  );
  const fmfPercent = Number(((composite / 5) * 100).toFixed(1));

  return {
    domainExpertise,
    networkWedge,
    techAdvantage,
    resiliencePassion,
    composite,
    fmfPercent,
  };
}

export function tierFromFmfPercent(fmfPercent: number): 'strong' | 'moderate' | 'weak' {
  if (fmfPercent >= 85) return 'strong';
  if (fmfPercent >= 60) return 'moderate';
  return 'weak';
}
