import fs from 'fs/promises';

import { baselinePath, loadThresholdPolicy } from '../config/default';
import type {
  BaselineFile,
  ComparisonResult,
  ComparisonRow,
  ScenarioResult,
  TurnSegment,
} from '../types';
import { findBaselineMetric } from './baseline';

function deltaPct(baseline: number, current: number): number {
  if (baseline <= 0) return current > 0 ? 100 : 0;
  return ((current - baseline) / baseline) * 100;
}

export async function compareScenarioToBaseline(
  versionId: string,
  runId: string,
  scenario: ScenarioResult,
  baselineVersion: string
): Promise<ComparisonResult> {
  const policy = loadThresholdPolicy();
  const path = baselinePath(
    versionId,
    baselineVersion,
    scenario.agentVariant,
    scenario.scenarioId
  );
  let baseline: BaselineFile;
  try {
    const raw = await fs.readFile(path, 'utf8');
    baseline = JSON.parse(raw) as BaselineFile;
  } catch {
    throw new Error(
      `Baseline not found: ${path}. Create with: perf baseline:create --run <run> --baseline ${baselineVersion}`
    );
  }

  const rows: ComparisonRow[] = [];
  const insufficient: string[] = [];

  const check = (
    metric: 'response.first_byte' | 'turn.end_to_end',
    segment: TurnSegment,
    currentP95: number,
    count: number
  ) => {
    const key = `${metric}:${segment}`;
    if (count < policy.minSampleCount) {
      insufficient.push(key);
      rows.push({
        metric,
        segment,
        baselineP95: findBaselineMetric(baseline, metric, segment)?.p95 ?? 0,
        currentP95,
        deltaPct: 0,
        thresholdPct: policy.maxRelativeRegressionPct,
        passed: true,
      });
      return;
    }
    const b = findBaselineMetric(baseline, metric, segment);
    if (!b) {
      rows.push({
        metric,
        segment,
        baselineP95: 0,
        currentP95,
        deltaPct: 100,
        thresholdPct: policy.maxRelativeRegressionPct,
        passed: false,
      });
      return;
    }
    const d = deltaPct(b.p95, currentP95);
    const passed = d <= policy.maxRelativeRegressionPct;
    rows.push({
      metric,
      segment,
      baselineP95: b.p95,
      currentP95,
      deltaPct: d,
      thresholdPct: policy.maxRelativeRegressionPct,
      passed,
    });
  };

  for (const seg of scenario.segments) {
    check(
      'response.first_byte',
      seg.segment,
      seg.responseFirstByte.p95,
      seg.responseFirstByte.count
    );
    check(
      'turn.end_to_end',
      seg.segment,
      seg.turnEndToEnd.p95,
      seg.turnEndToEnd.count
    );
  }

  const passed = rows.every((r) => r.passed);

  return {
    runId,
    baselineVersion,
    agentVariant: scenario.agentVariant,
    scenarioId: scenario.scenarioId,
    passed,
    rows,
    insufficientSampleSegments: insufficient,
  };
}

export function mergeComparisons(results: ComparisonResult[]): {
  passed: boolean;
  results: ComparisonResult[];
} {
  return {
    passed: results.every((r) => r.passed),
    results,
  };
}
