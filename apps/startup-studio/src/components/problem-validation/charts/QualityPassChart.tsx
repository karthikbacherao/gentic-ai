'use client';

import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { BarChart } from '@mui/x-charts/BarChart';
import type { BoardRollups } from '@/lib/problem-validation/artifacts/board-schema';

type Props = {
  id: string;
  ariaLabel: string;
  rollups?: BoardRollups;
  caption?: string;
};

export function QualityPassChart({ id, ariaLabel, rollups, caption }: Props) {
  if (!rollups || rollups.callsCompleted === 0) {
    return (
      <Box id={id} role="img" aria-label={ariaLabel}>
        <Typography variant="body2" color="text.secondary">
          Quality-gate bars appear after interviews are confirmed.
        </Typography>
      </Box>
    );
  }

  const passPct =
    rollups.callsCompleted === 0
      ? 0
      : Math.round((rollups.passedMomTestCount / rollups.callsCompleted) * 1000) / 10;

  return (
    <Box id={id} role="img" aria-label={ariaLabel} sx={{ width: '100%', mb: 2 }}>
      <Typography variant="subtitle2" fontWeight={700} gutterBottom>
        Mom Test quality gate
      </Typography>
      <BarChart
        height={200}
        layout="horizontal"
        hideLegend
        margin={{ left: 8, right: 24, top: 8, bottom: 8 }}
        yAxis={[
          {
            data: ['Pass rate %', 'OON % (passed)', 'Strong pain %'],
            width: 130,
            scaleType: 'band',
          },
        ]}
        xAxis={[{ min: 0, max: 100, label: '%' }]}
        series={[
          {
            id: 'quality',
            data: [passPct, rollups.outOfNetworkRatioPercent, rollups.strongPainPercentAmongPassed],
            label: '%',
            color: '#0f766e',
          },
        ]}
        grid={{ vertical: true }}
      />
      {caption ? (
        <Typography variant="caption" color="text.secondary" display="block">
          {caption}
        </Typography>
      ) : null}
    </Box>
  );
}
