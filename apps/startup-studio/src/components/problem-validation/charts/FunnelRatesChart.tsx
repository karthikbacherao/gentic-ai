'use client';

import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { BarChart } from '@mui/x-charts/BarChart';
import type { FunnelMetrics } from '@/lib/problem-validation/artifacts/board-schema';

type Props = {
  id: string;
  ariaLabel: string;
  funnelByExperiment: FunnelMetrics[];
  caption?: string;
};

function rate(numer: number, denom: number): number {
  if (!denom) return 0;
  return Math.round((numer / denom) * 1000) / 10;
}

export function FunnelRatesChart({ id, ariaLabel, funnelByExperiment, caption }: Props) {
  if (!funnelByExperiment.length) {
    return (
      <Box id={id} role="img" aria-label={ariaLabel}>
        <Typography variant="body2" color="text.secondary">
          Funnel rates appear after experiment metrics are logged.
        </Typography>
      </Box>
    );
  }

  const labels = funnelByExperiment.map((r) => r.experimentId);
  const openRates = funnelByExperiment.map((r) => rate(r.opensCount, r.messagesSent));
  const replyRates = funnelByExperiment.map((r) => rate(r.repliesCount, r.leadsContacted));
  const bookRates = funnelByExperiment.map((r) => rate(r.callsBooked, r.leadsContacted));

  return (
    <Box id={id} role="img" aria-label={ariaLabel} sx={{ width: '100%', mb: 2 }}>
      <Typography variant="subtitle2" fontWeight={700} gutterBottom>
        Funnel conversion rates
      </Typography>
      <BarChart
        height={240}
        hideLegend={false}
        margin={{ left: 8, right: 8, top: 16, bottom: 8 }}
        xAxis={[{ data: labels, scaleType: 'band' }]}
        yAxis={[{ min: 0, max: 100, label: '%' }]}
        series={[
          { id: 'open', data: openRates, label: 'Open %', color: '#0f766e' },
          { id: 'reply', data: replyRates, label: 'Reply %', color: '#0369a1' },
          { id: 'book', data: bookRates, label: 'Book %', color: '#a16207' },
        ]}
        grid={{ horizontal: true }}
      />
      {caption ? (
        <Typography variant="caption" color="text.secondary" display="block">
          {caption}
        </Typography>
      ) : null}
    </Box>
  );
}
