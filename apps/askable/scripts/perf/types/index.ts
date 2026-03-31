/**
 * AS-PERF-3-8: shared types for the performance regression framework.
 */

export type AgentVariant = 'website' | 'telephony';

export type TurnType = 'normal' | 'tool_call' | 'tool_error' | 'tool_timeout';

export type TurnSegment = 'all_turns' | 'normal_turns' | 'tool_involved_turns';

export interface PerfEnvironment {
  releaseVersion: string;
  baselineVersion?: string;
  agentVariant: AgentVariant;
  scenarioId: string;
  environment: string;
  region?: string;
  warmMode: 'warm' | 'cold';
  commitSha?: string;
  modelProvider?: string;
  modelName?: string;
  timestamp: string;
}

export interface TurnRecord {
  turnIndex: number;
  turnType: TurnType;
  toolCallCount: number;
  toolChainDepth: number;
  /** Latency ms from L2 ingress to first response byte */
  responseFirstByteMs: number;
  /** Latency ms from L2 ingress to turn completion */
  turnEndToEndMs: number;
}

export interface MetricDistribution {
  p50: number;
  p95: number;
  p99: number;
  min: number;
  max: number;
  mean: number;
  stdDev: number;
  count: number;
}

export interface SegmentMetrics {
  segment: TurnSegment;
  responseFirstByte: MetricDistribution;
  turnEndToEnd: MetricDistribution;
  sampleNote?: string;
}

export interface LayerMetric {
  metric: string;
  distribution: MetricDistribution;
  note?: string;
}

export interface ScenarioResult {
  scenarioId: string;
  agentVariant: AgentVariant;
  success: boolean;
  errorMessage?: string;
  turns: TurnRecord[];
  segments: SegmentMetrics[];
  /** Optional layer-wise/phase-wise latency distributions for this scenario. */
  layerMetrics?: LayerMetric[];
  /** Optional raw counters for connection phase (stub) */
  connectionSampleMs?: number;
}

export interface PerfRunManifest {
  runId: string;
  suite: string;
  releaseVersion: string;
  createdAt: string;
  scenarios: ScenarioResult[];
  /** Derived: tool overhead delta (normal vs tool-involved) when computable */
  toolOverheadDeltaMs?: number | null;
}

export interface BaselineMetricEntry {
  metric: string;
  segment: TurnSegment;
  p50: number;
  p95: number;
  p99: number;
  mean: number;
  count: number;
}

export interface BaselineFile {
  baselineVersion: string;
  agentVariant: AgentVariant;
  scenarioId: string;
  capturedAt: string;
  sourceRunId?: string;
  metrics: BaselineMetricEntry[];
}

export interface ComparisonRow {
  metric: string;
  segment: TurnSegment;
  baselineP95: number;
  currentP95: number;
  deltaPct: number;
  thresholdPct: number;
  passed: boolean;
}

export interface ComparisonResult {
  runId: string;
  baselineVersion: string;
  agentVariant: AgentVariant;
  scenarioId: string;
  passed: boolean;
  rows: ComparisonRow[];
  insufficientSampleSegments: string[];
}
