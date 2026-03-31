import type { PerfRunManifest, ScenarioResult, SegmentMetrics } from '../../types';

function row(
  runId: string,
  scenarioId: string,
  seg: SegmentMetrics,
  metricKey: 'responseFirstByte' | 'turnEndToEnd'
): string {
  const d = seg[metricKey];
  return [
    runId,
    scenarioId,
    seg.segment,
    metricKey,
    String(d.p50),
    String(d.p95),
    String(d.p99),
    String(d.mean),
    String(d.min),
    String(d.max),
    String(d.count),
    seg.sampleNote ?? '',
  ]
    .map((c) => (c.includes(',') ? `"${c.replace(/"/g, '""')}"` : c))
    .join(',');
}

const HEADER =
  'runId,scenarioId,segment,metric,p50,p95,p99,mean,min,max,count,note';

export function manifestToCsv(manifest: PerfRunManifest): string {
  const lines = [HEADER];
  for (const s of manifest.scenarios) {
    for (const seg of s.segments) {
      lines.push(
        row(manifest.runId, s.scenarioId, seg, 'responseFirstByte')
      );
      lines.push(row(manifest.runId, s.scenarioId, seg, 'turnEndToEnd'));
    }
    for (const m of s.layerMetrics ?? []) {
      const d = m.distribution;
      lines.push(
        [
          manifest.runId,
          s.scenarioId,
          'layer_metrics',
          m.metric,
          String(d.p50),
          String(d.p95),
          String(d.p99),
          String(d.mean),
          String(d.min),
          String(d.max),
          String(d.count),
          m.note ?? '',
        ]
          .map((c) => (c.includes(',') ? `"${c.replace(/"/g, '""')}"` : c))
          .join(',')
      );
    }
  }
  return lines.join('\n') + '\n';
}

export function scenarioFlatRows(s: ScenarioResult): string[][] {
  const rows: string[][] = [];
  for (const seg of s.segments) {
    for (const metricKey of ['responseFirstByte', 'turnEndToEnd'] as const) {
      const d = seg[metricKey];
      rows.push([
        s.scenarioId,
        seg.segment,
        metricKey,
        String(d.p50),
        String(d.p95),
        String(d.p99),
        String(d.mean),
        String(d.min),
        String(d.max),
        String(d.count),
        seg.sampleNote ?? '',
      ]);
    }
  }
  return rows;
}
