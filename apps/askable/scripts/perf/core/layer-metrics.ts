import { distribution } from '../utils/stats';
import type { LayerMetric } from '../types';

export function layerMetric(
  metric: string,
  samples: number[],
  note?: string
): LayerMetric {
  return {
    metric,
    distribution: distribution(samples),
    note,
  };
}
