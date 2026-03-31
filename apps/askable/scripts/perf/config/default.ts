import path from 'path';
import type { AgentVariant } from '../types';

/**
 * Resolve `apps/askable` root from this file.
 * - source path: scripts/perf/config -> ../../../
 * - compiled path: scripts/perf/dist/config -> ../../../../
 */
export function getAskableRoot(): string {
  const candidate = path.resolve(__dirname, '..', '..', '..');
  return path.basename(candidate) === 'scripts'
    ? path.resolve(candidate, '..')
    : candidate;
}

export function perfRoot(versionId: string): string {
  return path.join(getAskableRoot(), 'test-results', versionId, 'perf');
}

export function runsDir(versionId: string): string {
  return path.join(perfRoot(versionId), 'runs');
}

export function baselinesDir(versionId: string): string {
  return path.join(perfRoot(versionId), 'baselines');
}

export function comparisonsDir(versionId: string): string {
  return path.join(perfRoot(versionId), 'comparisons');
}

/** Default regression thresholds: max allowed % increase in p95 vs baseline */
export const DEFAULT_THRESHOLD_PCT = 15;

export interface ThresholdPolicy {
  maxRelativeRegressionPct: number;
  minSampleCount: number;
}

export function defaultThresholdPolicy(): ThresholdPolicy {
  return {
    maxRelativeRegressionPct: DEFAULT_THRESHOLD_PCT,
    minSampleCount: 5,
  };
}

/** Override via ASKABLE_PERF_MAX_REGRESSION_PCT and ASKABLE_PERF_MIN_SAMPLE_COUNT */
export function loadThresholdPolicy(): ThresholdPolicy {
  const maxEnv = process.env.ASKABLE_PERF_MAX_REGRESSION_PCT;
  const minEnv = process.env.ASKABLE_PERF_MIN_SAMPLE_COUNT;
  const base = defaultThresholdPolicy();
  return {
    maxRelativeRegressionPct:
      maxEnv !== undefined && maxEnv !== ''
        ? Number.parseFloat(maxEnv)
        : base.maxRelativeRegressionPct,
    minSampleCount:
      minEnv !== undefined && minEnv !== ''
        ? Number.parseInt(minEnv, 10)
        : base.minSampleCount,
  };
}

export function baselinePath(
  versionId: string,
  baselineVersion: string,
  agentVariant: AgentVariant,
  scenarioId: string
): string {
  return path.join(
    baselinesDir(versionId),
    baselineVersion,
    agentVariant,
    `${scenarioId}.json`
  );
}
