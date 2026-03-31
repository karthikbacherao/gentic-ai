import type {
  BaselineFile,
  BaselineMetricEntry,
  ScenarioResult,
  TurnSegment,
} from '../types';

export function scenarioToBaselineMetrics(
  scenario: ScenarioResult
): BaselineMetricEntry[] {
  const out: BaselineMetricEntry[] = [];
  for (const seg of scenario.segments) {
    out.push({
      metric: 'response.first_byte',
      segment: seg.segment,
      p50: seg.responseFirstByte.p50,
      p95: seg.responseFirstByte.p95,
      p99: seg.responseFirstByte.p99,
      mean: seg.responseFirstByte.mean,
      count: seg.responseFirstByte.count,
    });
    out.push({
      metric: 'turn.end_to_end',
      segment: seg.segment,
      p50: seg.turnEndToEnd.p50,
      p95: seg.turnEndToEnd.p95,
      p99: seg.turnEndToEnd.p99,
      mean: seg.turnEndToEnd.mean,
      count: seg.turnEndToEnd.count,
    });
  }
  return out;
}

export function buildBaselineFile(
  baselineVersion: string,
  scenario: ScenarioResult,
  sourceRunId?: string
): BaselineFile {
  return {
    baselineVersion,
    agentVariant: scenario.agentVariant,
    scenarioId: scenario.scenarioId,
    capturedAt: new Date().toISOString(),
    sourceRunId,
    metrics: scenarioToBaselineMetrics(scenario),
  };
}

export function findBaselineMetric(
  baseline: BaselineFile,
  metric: 'response.first_byte' | 'turn.end_to_end',
  segment: TurnSegment
): BaselineMetricEntry | undefined {
  return baseline.metrics.find((m) => m.metric === metric && m.segment === segment);
}
