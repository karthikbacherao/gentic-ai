'use client';

import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { BarChart } from '@mui/x-charts/BarChart';

export type ScoreBarItem = {
  id: string;
  label: string;
  value: number;
  max?: number;
  band?: 'superpower' | 'core' | 'gap' | string;
};

const BAND_COLOR: Record<string, string> = {
  superpower: '#6366f1',
  core: '#8b5cf6',
  gap: '#b45309',
};

export function ScoreBars({
  id,
  title,
  items,
}: {
  id: string;
  title?: string;
  items: ScoreBarItem[];
}) {
  const labels = items.map((item) => item.label);
  const values = items.map((item) => item.value);
  const colors = items.map((item) => BAND_COLOR[item.band || ''] || '#64748b');
  const max = Math.max(10, ...items.map((item) => item.max ?? 10));
  const height = Math.max(220, items.length * 44);

  return (
    <Box id={id} sx={{ mb: 2 }}>
      {title ? (
        <Typography variant="subtitle1" fontWeight={700} gutterBottom>
          {title}
        </Typography>
      ) : null}
      <BarChart
        height={height}
        layout="horizontal"
        hideLegend
        margin={{ left: 8, right: 24, top: 8, bottom: 8 }}
        yAxis={[
          {
            data: labels,
            width: 128,
            scaleType: 'band',
          },
        ]}
        xAxis={[
          {
            min: 0,
            max,
            label: 'Verified score',
          },
        ]}
        series={[
          {
            id: 'verified',
            data: values,
            label: 'Verified',
          },
        ]}
        // Per-bar colors via CSS on bars is limited; use a single brand color with band captions below.
        colors={['#6366f1']}
        grid={{ vertical: true }}
      />
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mt: 0.5 }}>
        {items.map((item, index) => (
          <Typography key={item.id} id={item.id} variant="caption" color="text.secondary">
            <Box
              component="span"
              sx={{
                display: 'inline-block',
                width: 8,
                height: 8,
                borderRadius: '50%',
                bgcolor: colors[index],
                mr: 0.75,
              }}
            />
            {item.label}: {item.value.toFixed(1)}
            {item.band ? ` · ${item.band}` : ''}
          </Typography>
        ))}
      </Box>
    </Box>
  );
}
