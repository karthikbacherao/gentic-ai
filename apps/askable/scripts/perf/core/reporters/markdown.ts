import type { ComparisonResult, PerfRunManifest } from '../../types';

export function manifestSummaryMd(manifest: PerfRunManifest): string {
  const lines: string[] = [
    `# Perf run ${manifest.runId}`,
    '',
    `- Suite: \`${manifest.suite}\``,
    `- Release: \`${manifest.releaseVersion}\``,
    `- Created: ${manifest.createdAt}`,
    '',
  ];
  if (manifest.toolOverheadDeltaMs != null) {
    lines.push(
      `- Tool overhead delta (mean tool turn e2e - mean normal): **${manifest.toolOverheadDeltaMs.toFixed(2)} ms**`,
      ''
    );
  }
  for (const s of manifest.scenarios) {
    lines.push(`## ${s.scenarioId} (${s.agentVariant})`, '');
    lines.push(
      `- Status: **${s.success ? 'ok' : 'failed'}**`,
      ''
    );
    if (s.errorMessage) {
      lines.push(`- ${s.success ? 'Note' : 'Error'}: ${s.errorMessage}`, '');
    }
    if (s.connectionSampleMs != null) {
      lines.push(
        `- Connection mean (samples): **${s.connectionSampleMs.toFixed(0)} ms**`,
        ''
      );
    }
    for (const seg of s.segments) {
      lines.push(`### ${seg.segment}`, '');
      lines.push(
        '| Metric | p50 | p95 | p99 | mean | count |',
        '|--------|-----|-----|-----|------|-------|'
      );
      const r = seg.responseFirstByte;
      const e = seg.turnEndToEnd;
      lines.push(
        `| response.first_byte.ms | ${r.p50.toFixed(1)} | ${r.p95.toFixed(1)} | ${r.p99.toFixed(1)} | ${r.mean.toFixed(1)} | ${r.count} |`,
        `| turn.end_to_end.ms | ${e.p50.toFixed(1)} | ${e.p95.toFixed(1)} | ${e.p99.toFixed(1)} | ${e.mean.toFixed(1)} | ${e.count} |`,
        ''
      );
      if (seg.sampleNote) {
        lines.push(`_Note: ${seg.sampleNote}_`, '');
      }
    }
    if (s.layerMetrics?.length) {
      lines.push('### layer_metrics', '');
      lines.push(
        '| Metric | p50 | p95 | p99 | mean | count |',
        '|--------|-----|-----|-----|------|-------|'
      );
      for (const m of s.layerMetrics) {
        const d = m.distribution;
        lines.push(
          `| ${m.metric} | ${d.p50.toFixed(1)} | ${d.p95.toFixed(1)} | ${d.p99.toFixed(1)} | ${d.mean.toFixed(1)} | ${d.count} |`
        );
      }
      lines.push('');
      for (const m of s.layerMetrics) {
        if (m.note) {
          lines.push(`_Note (${m.metric}): ${m.note}_`, '');
        }
      }
    }
  }
  return lines.join('\n');
}

export function comparisonSummaryMd(c: ComparisonResult): string {
  const status = c.passed ? 'PASS' : 'FAIL';
  const lines = [
    `# Comparison: ${c.runId} vs baseline ${c.baselineVersion}`,
    '',
    `**Verdict: ${status}**`,
    '',
    `Scenario: \`${c.scenarioId}\` (${c.agentVariant})`,
    '',
  ];
  if (c.insufficientSampleSegments.length) {
    lines.push(
      'Insufficient sample segments:',
      ...c.insufficientSampleSegments.map((x) => `- ${x}`),
      ''
    );
  }
  lines.push(
    '| Metric | Segment | baseline p95 | current p95 | delta % | threshold % |',
    '|--------|---------|--------------|-------------|---------|-------------|'
  );
  for (const r of c.rows) {
    lines.push(
      `| ${r.metric} | ${r.segment} | ${r.baselineP95.toFixed(2)} | ${r.currentP95.toFixed(2)} | ${r.deltaPct.toFixed(2)} | ${r.thresholdPct} |`
    );
  }
  lines.push('');
  return lines.join('\n');
}
