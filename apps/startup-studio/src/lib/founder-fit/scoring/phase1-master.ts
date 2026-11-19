import { fmfDomainOptions, fmfTierCopy } from '@/cms/founder-fit';
import type { Stage1ProfileDraft } from '@/lib/founder-fit/artifacts/stage1-schema';
import type { Stage2MindsetComplete } from '@/lib/founder-fit/artifacts/stage2-schema';
import type { Stage3CapabilityComplete } from '@/lib/founder-fit/artifacts/stage3-schema';
import type { Stage4FmfComplete } from '@/lib/founder-fit/artifacts/stage4-schema';
import { scoreArchetype } from './archetype';
import { scoreCompetencies } from './competency';
import { placeOnFmfMatrix, resolveGateColor, type FmfGateColor } from './matrix';
import { scoreNfx, tierFromFmfPercent } from './nfx';

export type Phase1MasterResult = {
  nfx: ReturnType<typeof scoreNfx>;
  tier: 'strong' | 'moderate' | 'weak';
  matrix: ReturnType<typeof placeOnFmfMatrix>;
  gate: FmfGateColor;
  unlockIdeation: boolean;
  gateCopy: string;
  phase2: {
    searchBoundary: string;
    allowedBusinessModels: string[];
    recommendedFrameworks: string[];
    disqualifiedPaths: string[];
    maxBuildDays: number;
    mitigationsAttached: boolean;
  };
  diagnosticSummary: string;
};

const GATE_COPY: Record<FmfGateColor, string> = {
  green: 'Green light — Ideation unlocks in this domain.',
  yellow: 'Yellow light — Ideation unlocks with gap mitigations attached.',
  red: 'Red light — Ideation stays locked. Revisit domain anchors or founder–market fit before continuing.',
};

function labelOf(
  group: keyof typeof fmfDomainOptions,
  value: string,
): string {
  return fmfDomainOptions[group].find((row) => row.value === value)?.label || value;
}

export function buildPhase1Master(input: {
  stage1: Stage1ProfileDraft;
  stage2: Stage2MindsetComplete;
  stage3: Stage3CapabilityComplete;
  stage4: Stage4FmfComplete;
}): Phase1MasterResult {
  const nfx = scoreNfx({ stage1: input.stage1, stage3: input.stage3 });
  const tier = tierFromFmfPercent(nfx.fmfPercent);
  const matrix = placeOnFmfMatrix({
    stage1: input.stage1,
    anchors: input.stage4.anchors,
    nfx,
  });
  const gate = resolveGateColor({ tier, quadrantGate: matrix.quadrantGate });
  const unlockIdeation = gate !== 'red';

  const mindset = scoreArchetype(input.stage2);
  const competency = scoreCompetencies({ draft: input.stage3, stage1: input.stage1 });
  const king =
    input.stage1.governance?.richVsKing === 'king' ||
    input.stage1.governance?.ventureArchetype === 'bootstrapped_cashflow';

  const disqualifiedPaths: string[] = [];
  if (king || input.stage1.governance?.dilutionOpenness === 'zero') {
    disqualifiedPaths.push('Institutional VC Pitching Tracks');
  }
  if (mindset.primary === 'tech_driven') {
    disqualifiedPaths.push('Build-before-discovery / custom IDE before transcripts');
  }
  if (matrix.quadrant === 'graveyard_trap') {
    disqualifiedPaths.push('Persist current domain without pivot');
  }
  if (input.stage4.anchors.buyerClass === 'prosumer_developer') {
    disqualifiedPaths.push('Consumer B2C Applications');
  }
  if (competency.classified.gaps.includes('gtm')) {
    disqualifiedPaths.push('High-CAC Cold Ad Acquisition Models');
  }

  const industryLabel =
    input.stage4.anchors.broadIndustry === 'other' &&
    (input.stage4.anchors.broadIndustryOther || '').trim()
      ? (input.stage4.anchors.broadIndustryOther || '').trim()
      : labelOf('broadIndustry', input.stage4.anchors.broadIndustry);
  const buyerLabel = labelOf('buyerClass', input.stage4.anchors.buyerClass);
  const valueLabel = labelOf('primaryValueVector', input.stage4.anchors.primaryValueVector);

  return {
    nfx,
    tier,
    matrix,
    gate,
    unlockIdeation,
    gateCopy: `${GATE_COPY[gate]} ${fmfTierCopy[tier].protocol}`,
    phase2: {
      searchBoundary: `${industryLabel} · ${buyerLabel} · ${valueLabel}`,
      allowedBusinessModels: ['B2B SaaS', 'Workflow Automation Tools'],
      recommendedFrameworks:
        mindset.primary === 'tech_driven'
          ? ['Tech Shift & Paradigm Arbitrage (Primary)', 'Unbundling & JTBD Workarounds (Secondary)']
          : ['Unbundling & JTBD Workarounds (Primary)', 'Tech Shift & Paradigm Arbitrage (Secondary)'],
      disqualifiedPaths,
      maxBuildDays: gate === 'green' ? 45 : gate === 'yellow' ? 30 : 0,
      mitigationsAttached: gate === 'yellow' || competency.classified.gaps.length > 0,
    },
    diagnosticSummary: `FMF ${nfx.fmfPercent}% (${fmfTierCopy[tier].label}) · ${matrix.quadrantLabel} · ${GATE_COPY[gate]}`,
  };
}
