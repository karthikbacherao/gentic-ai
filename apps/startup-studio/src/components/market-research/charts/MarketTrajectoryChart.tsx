'use client';

import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { LineChart } from '@mui/x-charts/LineChart';

type Props = {
  id: string;
  ariaLabel: string;
  baselineYear: number;
  baselineValueUsd?: number;
  forecastYear: number;
  forecastValueUsd?: number;
  caption?: string;
};

export function MarketTrajectoryChart({
  id,
  ariaLabel,
  baselineYear,
  baselineValueUsd,
  forecastYear,
  forecastValueUsd,
  caption,
}: Props) {
  if (baselineValueUsd == null || forecastValueUsd == null) {
    return (
      <Box id={id} role="img" aria-label={ariaLabel}>
        <Typography variant="body2" color="text.secondary">
          Macro trajectory unavailable — missing baseline or forecast.
        </Typography>
      </Box>
    );
  }

  return (
    <Box id={id} role="img" aria-label={ariaLabel} sx={{ width: '100%', maxWidth: 560 }}>
      <LineChart
        height={240}
        xAxis={[{ data: [baselineYear, forecastYear], scaleType: 'linear', label: 'Year' }]}
        series={[
          {
            id: 'macro',
            label: 'Market size (USD)',
            data: [baselineValueUsd, forecastValueUsd],
            area: true,
            color: '#0f766e',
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
      <Typography component="p" variant="caption" color="text.secondary" sx={{ mt: 0.5 }}>
        {baselineYear}: ${baselineValueUsd.toLocaleString('en-US')} → {forecastYear}: $
        {forecastValueUsd.toLocaleString('en-US')}
      </Typography>
    </Box>
  );
}
