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
    disqualifiedPaths.push('vc_pitch_track');
  }
  if (mindset.primary === 'tech_driven') {
    disqualifiedPaths.push('build_before_discovery');
  }
  if (matrix.quadrant === 'graveyard_trap') {
    disqualifiedPaths.push('persist_current_domain');
  }

  return {
    nfx,
    tier,
    matrix,
    gate,
    unlockIdeation,
    gateCopy: GATE_COPY[gate],
    phase2: {
      searchBoundary: `${input.stage4.anchors.broadIndustry} · ${input.stage4.anchors.buyerClass} · ${input.stage4.anchors.primaryValueVector}`,
      disqualifiedPaths,
      maxBuildDays: gate === 'green' ? 30 : gate === 'yellow' ? 21 : 0,
      mitigationsAttached: gate === 'yellow' || competency.classified.gaps.length > 0,
    },
    diagnosticSummary: `FMF ${nfx.fmfPercent}% (${tier}) · ${matrix.quadrantLabel} · ${GATE_COPY[gate]}`,
  };
}
