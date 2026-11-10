import { fmfQuadrantCopy } from '@/cms/founder-fit';
import type { Stage1ProfileDraft } from '@/lib/founder-fit/artifacts/stage1-schema';
import type { Stage4FmfComplete } from '@/lib/founder-fit/artifacts/stage4-schema';
import type { NfxScore } from './nfx';

export type FmfQuadrantId =
  | 'venture_sweet_spot'
  | 'niche_cash_flow'
  | 'outbound_grind'
  | 'graveyard_trap';

export type FmfGateColor = 'green' | 'yellow' | 'red';

export type MatrixPlacement = {
  quadrant: FmfQuadrantId;
  quadrantLabel: string;
  marketScaleHigh: boolean;
  fmfHigh: boolean;
  quadrantGate: FmfGateColor;
  protocol: string;
  strategicProfile: string;
};

function marketScaleHigh(stage1: Stage1ProfileDraft, anchors: Stage4FmfComplete['anchors']): boolean {
  if (stage1.governance?.ventureArchetype === 'venture_scale') return true;
  if (stage1.governance?.ventureArchetype === 'bootstrapped_cashflow') return false;
  if (stage1.governance?.ventureArchetype === 'side_hustle') return false;
  if (anchors.buyerClass === 'enterprise') return true;
  if (anchors.buyerClass === 'smb' || anchors.buyerClass === 'prosumer_developer') return false;
  return ['fintech', 'healthtech', 'b2b_saas', 'devtools'].includes(anchors.broadIndustry);
}

/**
 * Market × FMF 2×2 placement.
 * High FMF: NFX composite ≥ 3.8 · Low FMF: NFX composite < 3.5
 * (3.5–3.79 treated as high-fit side with yellow tier handling).
 */
export function placeOnFmfMatrix(input: {
  stage1: Stage1ProfileDraft;
  anchors: Stage4FmfComplete['anchors'];
  nfx: NfxScore;
}): MatrixPlacement {
  const marketHigh = marketScaleHigh(input.stage1, input.anchors);
  const fmfHigh = input.nfx.composite >= 3.5;

  let quadrant: FmfQuadrantId;
  if (marketHigh && fmfHigh) quadrant = 'venture_sweet_spot';
  else if (!marketHigh && fmfHigh) quadrant = 'niche_cash_flow';
  else if (marketHigh && !fmfHigh) quadrant = 'outbound_grind';
  else quadrant = 'graveyard_trap';

  const quadrantGate: FmfGateColor =
    quadrant === 'graveyard_trap'
      ? 'red'
      : quadrant === 'outbound_grind'
        ? 'yellow'
        : quadrant === 'niche_cash_flow'
          ? 'green'
          : 'green';

  const copy = fmfQuadrantCopy[quadrant];

  return {
    quadrant,
    quadrantLabel: copy.label,
    marketScaleHigh: marketHigh,
    fmfHigh,
    quadrantGate,
    protocol: copy.protocol,
    strategicProfile: copy.profile,
  };
}

export function resolveGateColor(input: {
  tier: 'strong' | 'moderate' | 'weak';
  quadrantGate: FmfGateColor;
}): FmfGateColor {
  const tierGate: FmfGateColor =
    input.tier === 'strong' ? 'green' : input.tier === 'moderate' ? 'yellow' : 'red';
  if (tierGate === 'red' || input.quadrantGate === 'red') return 'red';
  if (tierGate === 'yellow' || input.quadrantGate === 'yellow') return 'yellow';
  return 'green';
}

export const FMF_MATRIX_QUADRANTS = [
  {
    id: 'niche_cash_flow',
    title: 'Niche Cash-Flow Zone',
    blurb: 'Low scale · High FMF',
  },
  {
    id: 'venture_sweet_spot',
    title: 'Venture Sweet Spot',
    blurb: 'High scale · High FMF',
  },
  {
    id: 'graveyard_trap',
    title: 'The Graveyard Trap',
    blurb: 'Low scale · Low FMF',
  },
  {
    id: 'outbound_grind',
    title: 'The Outbound Grind',
    blurb: 'High scale · Low FMF',
  },
] as const;
