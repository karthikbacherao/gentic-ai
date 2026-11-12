'use client';

import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { BarChart } from '@mui/x-charts/BarChart';

type Props = {
  id: string;
  ariaLabel: string;
  bottomUpTamBaseUsd: number;
  topDownTamBaseUsd: number;
  ratio: number;
  triggered: boolean;
  caption?: string;
};

export function DivergenceCompareChart({
  id,
  ariaLabel,
  bottomUpTamBaseUsd,
  topDownTamBaseUsd,
  ratio,
  triggered,
  caption,
}: Props) {
  return (
    <Box id={id} role="img" aria-label={ariaLabel} sx={{ width: '100%', maxWidth: 480 }}>
      <BarChart
        height={220}
        layout="horizontal"
        yAxis={[{ data: ['Bottom-Up', 'Top-Down'], width: 100, scaleType: 'band' }]}
        series={[
          {
            id: 'tam',
            label: 'TAM (base)',
            data: [bottomUpTamBaseUsd, topDownTamBaseUsd],
            color: triggered ? '#b45309' : '#0f766e',
          },
        ]}
        margin={{ left: 8, right: 24, top: 8, bottom: 8 }}
        grid={{ vertical: true }}
      />
      <Typography variant="caption" color="text.secondary" display="block">
        Ratio {ratio}×{triggered ? ' — divergence gate fired (Bottom-Up primary)' : ' — within 3×'}
      </Typography>
      {caption ? (
        <Typography variant="caption" color="text.secondary" display="block">
          {caption}
        </Typography>
      ) : null}
    </Box>
  );
}
