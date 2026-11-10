import type { Stage1ProfileDraft } from '@/lib/founder-fit/artifacts/stage1-schema';
import type { Stage4FmfComplete } from '@/lib/founder-fit/artifacts/stage4-schema';
import type { NfxScore } from './nfx';
import { tierFromFmfPercent } from './nfx';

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
};

const LABELS: Record<FmfQuadrantId, string> = {
  venture_sweet_spot: 'Venture Sweet Spot',
  niche_cash_flow: 'Niche Cash-Flow',
  outbound_grind: 'Outbound Grind',
  graveyard_trap: 'Graveyard Trap',
};

function marketScaleHigh(stage1: Stage1ProfileDraft, anchors: Stage4FmfComplete['anchors']): boolean {
  if (stage1.governance?.ventureArchetype === 'venture_scale') return true;
  if (stage1.governance?.ventureArchetype === 'bootstrapped_cashflow') return false;
  if (stage1.governance?.ventureArchetype === 'side_hustle') return false;
  // Fallback: enterprise / fintech / healthcare lean higher scale.
  return ['fintech', 'healthcare', 'b2b_saas'].includes(anchors.broadIndustry);
}

/**
 * Market × FMF 2×2 placement from NFX composite + venture/domain market proxy.
 */
export function placeOnFmfMatrix(input: {
  stage1: Stage1ProfileDraft;
  anchors: Stage4FmfComplete['anchors'];
  nfx: NfxScore;
}): MatrixPlacement {
  const marketHigh = marketScaleHigh(input.stage1, input.anchors);
  const tier = tierFromFmfPercent(input.nfx.fmfPercent);
  const fmfHigh = tier !== 'weak';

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
        : 'green';

  return {
    quadrant,
    quadrantLabel: LABELS[quadrant],
    marketScaleHigh: marketHigh,
    fmfHigh,
    quadrantGate,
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
  { id: 'niche_cash_flow', title: 'Niche Cash-Flow', blurb: 'High fit · lower scale' },
  { id: 'venture_sweet_spot', title: 'Venture Sweet Spot', blurb: 'High fit · high scale' },
  { id: 'graveyard_trap', title: 'Graveyard Trap', blurb: 'Low fit · low scale' },
  { id: 'outbound_grind', title: 'Outbound Grind', blurb: 'Low fit · high scale' },
] as const;
