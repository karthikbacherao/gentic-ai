import type { Divergence } from '@/lib/market-research/artifacts/phase3-master-schema';

export type DivergenceResult = Divergence;

export function reconcileDivergence(input: {
  bottomUpTamBaseUsd: number;
  topDownTamBaseUsd: number;
  threshold?: 3;
  rootCause?: Divergence['rootCause'];
  rootCauseNotes?: string;
}): DivergenceResult {
  const threshold = input.threshold ?? 3;
  const bu = Math.max(1, input.bottomUpTamBaseUsd);
  const td = Math.max(1, input.topDownTamBaseUsd);
  const ratio = Math.max(bu, td) / Math.min(bu, td);
  const triggered = ratio > threshold;

  return {
    triggered,
    ratio: Math.round(ratio * 100) / 100,
    threshold: 3,
    topDownTamBaseUsd: input.topDownTamBaseUsd,
    bottomUpTamBaseUsd: input.bottomUpTamBaseUsd,
    rootCause: triggered
      ? input.rootCause || 'category_definition_mismatch'
      : input.rootCause,
    rootCauseNotes: triggered
      ? input.rootCauseNotes ||
        'Top-Down vs Bottom-Up diverge > 3×; stage gate uses Bottom-Up as primary.'
      : input.rootCauseNotes,
    primaryStageGateMethod: triggered ? 'bottom_up' : 'blended',
  };
}
