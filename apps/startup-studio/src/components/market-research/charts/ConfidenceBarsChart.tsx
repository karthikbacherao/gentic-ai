'use client';

import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { BarChart } from '@mui/x-charts/BarChart';
import type { DataConfidence } from '@/lib/market-research/artifacts/dossier-schema';

const LABEL: Record<string, string> = {
  macro_baseline: 'Macro baseline',
  macro_cagr: 'Macro CAGR',
  total_accounts: 'Total accounts',
  reachable_accounts: 'Reachable accounts',
  incumbent_acv: 'Incumbent ACV',
  status_quo_cost: 'Status-quo cost',
};

type Props = {
  id: string;
  ariaLabel: string;
  rows: DataConfidence[];
  overallConfidencePct?: number;
  caption?: string;
};

export function ConfidenceBarsChart({
  id,
  ariaLabel,
  rows,
  overallConfidencePct,
  caption,
}: Props) {
  if (!rows.length) {
    return (
      <Box id={id} role="img" aria-label={ariaLabel}>
        <Typography variant="body2" color="text.secondary">
          Confidence scores appear after research extract.
        </Typography>
      </Box>
    );
  }

  const labels = rows.map((r) => LABEL[r.variableKey] || r.variableKey);
  const values = rows.map((r) => r.scorePct);
  const height = Math.max(220, rows.length * 40);

  return (
    <Box id={id} role="img" aria-label={ariaLabel} sx={{ width: '100%' }}>
      {overallConfidencePct != null ? (
        <Typography variant="subtitle2" fontWeight={700} gutterBottom>
          Overall confidence: {overallConfidencePct}%
        </Typography>
      ) : null}
      <BarChart
        height={height}
        layout="horizontal"
        hideLegend
        margin={{ left: 8, right: 24, top: 8, bottom: 8 }}
        yAxis={[{ data: labels, width: 140, scaleType: 'band' }]}
        xAxis={[{ min: 0, max: 100, label: 'Confidence %' }]}
        series={[{ id: 'confidence', data: values, label: 'Confidence', color: '#0f766e' }]}
        grid={{ vertical: true }}
      />
      {caption ? (
        <Typography variant="caption" color="text.secondary" display="block">
          {caption}
        </Typography>
      ) : null}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 0.5 }}>
        {rows.map((row) => (
          <Typography key={row.variableKey} variant="caption" color="text.secondary">
            {LABEL[row.variableKey] || row.variableKey}: {row.scorePct}% · {row.status}
          </Typography>
        ))}
      </Box>
    </Box>
  );
}
