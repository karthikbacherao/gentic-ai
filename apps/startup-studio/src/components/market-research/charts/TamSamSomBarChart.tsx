'use client';

import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { BarChart } from '@mui/x-charts/BarChart';
import type { MoneyScenario } from '@/lib/market-research/artifacts/phase3-master-schema';

type Props = {
  id: string;
  ariaLabel: string;
  tam: MoneyScenario;
  sam: MoneyScenario;
  som: MoneyScenario;
  caption?: string;
};

export function TamSamSomBarChart({ id, ariaLabel, tam, sam, som, caption }: Props) {
  return (
    <Box id={id} role="img" aria-label={ariaLabel} sx={{ width: '100%' }}>
      <BarChart
        height={280}
        xAxis={[{ data: ['Conservative', 'Base', 'Optimistic'], scaleType: 'band' }]}
        series={[
          {
            id: 'tam',
            label: 'TAM',
            data: [tam.conservativeUsd, tam.baseUsd, tam.optimisticUsd],
            color: '#0f766e',
          },
          {
            id: 'sam',
            label: 'SAM',
            data: [sam.conservativeUsd, sam.baseUsd, sam.optimisticUsd],
            color: '#155e75',
          },
          {
            id: 'som',
            label: 'SOM',
            data: [som.conservativeUsd, som.baseUsd, som.optimisticUsd],
            color: '#b45309',
          },
        ]}
        margin={{ left: 16, right: 16, top: 16, bottom: 8 }}
        grid={{ horizontal: true }}
      />
      {caption ? (
        <Typography variant="caption" color="text.secondary">
          {caption}
        </Typography>
      ) : null}
    </Box>
  );
}
