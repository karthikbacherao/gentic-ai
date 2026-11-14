import {
  DEFAULT_BUSINESS_PATHWAY,
  type BusinessPathwayId,
} from '@/lib/hypothesis/artifacts/pathways';
import type { FounderTrackHint } from './select-hypothesis-pathway';

/**
 * Recommend Pathway B* from founder track.
 * Bootstrapped cash-flow → B1 Lean Canvas + NFX moats.
 */
export function selectBusinessPathway(input?: {
  track?: FounderTrackHint;
  override?: BusinessPathwayId;
  overrideReason?: string;
}): {
  recommended: BusinessPathwayId;
  selected: BusinessPathwayId;
  reason: string;
} {
  const track = input?.track ?? 'bootstrapped';
  const recommended: BusinessPathwayId =
    track === 'bootstrapped' ? DEFAULT_BUSINESS_PATHWAY : 'B3_sequoia_unit_econ';

  const selected = input?.override ?? recommended;

  return {
    recommended,
    selected,
    reason:
      selected === 'B1_lean_canvas_nfx'
        ? 'Pre-PMF vertical AI needs Unfair Advantage + RATs before engineering.'
        : input?.overrideReason || 'Founder override.',
  };
}
