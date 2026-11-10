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

function warmCallsFloor(band?: string | null): number {
  switch (band) {
    case '25_plus':
      return 25;
    case '11_25':
      return 11;
    case '3_10':
      return 3;
    case '0_2':
      return 0;
    default:
      return 0;
  }
}

function isTechTier1(superpower?: string | null): boolean {
  return superpower === 'full_stack_ai';
}

function isTechTier2(superpower?: string | null): boolean {
  return superpower === 'product_ux';
}

/** Derive a 1–10 Ikigai proxy from narrative richness (MVP without a separate scorer). */
function ikigaiProxyScore(stage3: Stage3CapabilityComplete): number {
  const len =
    (stage3.ikigai.zeroCapitalProblem?.trim().length || 0) +
    (stage3.ikigai.zeroIncomeResilience?.trim().length || 0) +
    (stage3.ikigai.effortlessWork?.trim().length || 0);
  if (len >= 240) return 9;
  if (len >= 160) return 7.5;
  if (len >= 90) return 6.8;
  if (len >= 40) return 5;
  return 3;
}

function scoreDomainExpertise(tenureYears: number, domainVerified: number): NfxBand {
  if (tenureYears >= 5 && domainVerified >= 8.5) return 5;
  if (tenureYears < 2 && domainVerified < 6.5) return 1;
  if ((tenureYears >= 2 && tenureYears <= 4) || (domainVerified >= 6.5 && domainVerified <= 8.4)) {
    return 3;
  }
  if (tenureYears >= 5 || domainVerified >= 8.5) return 3;
  return 1;
}

function scoreNetworkWedge(warmCalls: number, gtmVerified: number): NfxBand {
  if (warmCalls >= 11 && gtmVerified >= 8.5) return 5;
  if (warmCalls <= 2 && gtmVerified < 6.5) return 1;
  if ((warmCalls >= 3 && warmCalls <= 10) || (gtmVerified >= 6.5 && gtmVerified <= 8.4)) {
    return 3;
  }
  if (warmCalls >= 11 || gtmVerified >= 8.5) return 3;
  return 1;
}

function scoreTechAdvantage(
  superpower: string | null | undefined,
  techVerified: number,
): NfxBand {
  if (isTechTier1(superpower) && techVerified >= 8.5) return 5;
  if (!isTechTier1(superpower) && !isTechTier2(superpower) && techVerified < 6.5) return 1;
  if (isTechTier2(superpower) || (techVerified >= 6.5 && techVerified <= 8.4)) return 3;
  if (isTechTier1(superpower) || techVerified >= 8.5) return 3;
  return 1;
}

function scoreResilience(
  ikigaiScore: number,
  commitment?: string | null,
): NfxBand {
  if (ikigaiScore >= 8.5 && commitment === 'full_time') return 5;
  if (ikigaiScore < 6.5 && (commitment === 'side_hustle' || !commitment)) return 1;
  if ((ikigaiScore >= 6.5 && ikigaiScore <= 8.4) || commitment === 'part_time') return 3;
  if (ikigaiScore >= 8.5 || commitment === 'full_time') return 3;
  return 1;
}

/**
 * NFX 4-vector scorer. Band scores are 1 / 3 / 5 per Stage 4 product matrix.
 * Composite = Σ (vector × weight); FMF% = (composite / 5) × 100.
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
  const warmCalls = warmCallsFloor(input.stage1.baselines?.warmNetworkBand);
  const ikigaiScore = ikigaiProxyScore(input.stage3);

  const domainExpertise = scoreDomainExpertise(tenure, domainVerified);
  const networkWedge = scoreNetworkWedge(warmCalls, gtmVerified);
  const techAdvantage = scoreTechAdvantage(
    input.stage1.baselines?.functionalSuperpower,
    techVerified,
  );
  const resiliencePassion = scoreResilience(
    ikigaiScore,
    input.stage1.baselines?.commitmentLevel,
  );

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
