/**
 * Metric helpers for perf scenarios (AS-PERF-3-8).
 * Scenarios compute raw samples; use `distribution` for aggregates.
 */

export { distribution, mean, percentile, stdDev } from '../../utils/stats';
export { buildSegments, toolOverheadDeltaMs } from '../segments';
