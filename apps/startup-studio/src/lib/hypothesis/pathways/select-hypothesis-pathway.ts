import {
  DEFAULT_HYPOTHESIS_PATHWAY,
  isHypothesisPathwayAllowed,
  type HypothesisPathwayId,
} from '@/lib/hypothesis/artifacts/pathways';

export type FounderTrackHint = 'bootstrapped' | 'venture';

/**
 * Recommend Pathway A* from founder track.
 * Bootstrapped + pretotype → A1 (XYZ numerical gates for Phase 6).
 */
export function selectHypothesisPathway(input?: {
  track?: FounderTrackHint;
  override?: HypothesisPathwayId;
  overrideReason?: string;
}): {
  recommended: HypothesisPathwayId;
  selected: HypothesisPathwayId;
  disqualified: HypothesisPathwayId[];
  reason: string;
} {
  const track = input?.track ?? 'bootstrapped';
  const recommended: HypothesisPathwayId =
    track === 'venture' ? 'A1_strategyzer_xyz' : DEFAULT_HYPOTHESIS_PATHWAY;

  const disqualified: HypothesisPathwayId[] = [];
  if (track === 'bootstrapped') disqualified.push('A4_sequoia_future_back');

  let selected = recommended;
  if (input?.override) {
    if (isHypothesisPathwayAllowed(input.override, { track })) {
      selected = input.override;
    }
  }

  return {
    recommended,
    selected,
    disqualified,
    reason:
      selected === 'A1_strategyzer_xyz'
        ? 'Phase 6 painted-door gates need numerical XYZ targets and VPC feature discipline.'
        : input?.overrideReason || 'Founder override.',
  };
}
