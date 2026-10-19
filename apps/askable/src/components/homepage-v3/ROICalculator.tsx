'use client';

import React from 'react';
import { Box, Divider, Slider, Stack, Typography } from '@mui/material';
import type { HomepageV3SpacingVariant, HomepageV3Sx } from './types';
import { stackGap } from './spacing';

export type ROICalculatorProps = {
  variant?: HomepageV3SpacingVariant;
  /** Default Askable usage $/minute (Build / Starter rate: 2¢) */
  defaultAskablePerMinute?: number;
  /** Default monthly platform fee (Build tier anchor) */
  defaultMonthlyPlatformUsd?: number;
  sx?: HomepageV3Sx;
};

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

export default function ROICalculator({
  variant = 'standard',
  defaultAskablePerMinute = 0.02,
  defaultMonthlyPlatformUsd = 299,
  sx,
}: ROICalculatorProps) {
  const gap = stackGap(variant);
  const [monthlyCalls, setMonthlyCalls] = React.useState(2400);
  const [ahtMinutes, setAhtMinutes] = React.useState(4.5);
  const [monthlyStaffUsd, setMonthlyStaffUsd] = React.useState(12000);
  const [monthlyPlatformUsd, setMonthlyPlatformUsd] = React.useState(defaultMonthlyPlatformUsd);
  const [askablePerMinute, setAskablePerMinute] = React.useState(defaultAskablePerMinute);

  const monthlyUsageUsd = monthlyCalls * ahtMinutes * askablePerMinute;
  const monthlyAiUsd = monthlyPlatformUsd + monthlyUsageUsd;
  const monthlySavingsUsd = monthlyStaffUsd - monthlyAiUsd;
  const annualSavingsUsd = monthlySavingsUsd * 12;
  const dailySavingsUsd = monthlySavingsUsd / 30;
  const paybackDays =
    monthlySavingsUsd > 0 && dailySavingsUsd > 0 ? monthlyPlatformUsd / dailySavingsUsd : null;

  const marksCalls = [
    { value: 500, label: '500' },
    { value: 5000, label: '5k' },
    { value: 15000, label: '15k' },
  ];

  return (
    <Stack spacing={gap} sx={sx}>
      <Box>
        <Typography variant="h6" fontWeight={800}>
          ROI calculator
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Compare human-loaded contact center cost to Askable usage plus a flat platform fee. Tune sliders for your
          operation — outputs are illustrative, not financial advice.
        </Typography>
      </Box>

      <Stack
        direction={{ xs: 'column', md: 'row' }}
        spacing={variant === 'dense' ? 2 : 3}
        alignItems="stretch"
      >
        <Stack spacing={variant === 'dense' ? 2 : 2.5} sx={{ flex: { md: '1 1 58%' }, minWidth: 0 }}>
            <Box>
              <Typography variant="subtitle2" gutterBottom>
                Monthly call volume: {monthlyCalls.toLocaleString()}
              </Typography>
              <Slider
                min={200}
                max={20000}
                step={100}
                value={monthlyCalls}
                onChange={(_, v) => setMonthlyCalls(v as number)}
                valueLabelDisplay="auto"
                marks={marksCalls}
              />
            </Box>
            <Box>
              <Typography variant="subtitle2" gutterBottom>
                Average handle time: {ahtMinutes.toFixed(1)} min
              </Typography>
              <Slider
                min={1}
                max={15}
                step={0.5}
                value={ahtMinutes}
                onChange={(_, v) => setAhtMinutes(v as number)}
                valueLabelDisplay="auto"
              />
            </Box>
            <Box>
              <Typography variant="subtitle2" gutterBottom>
                Monthly staff cost (loaded): ${monthlyStaffUsd.toLocaleString()}
              </Typography>
              <Slider
                min={2000}
                max={50000}
                step={500}
                value={monthlyStaffUsd}
                onChange={(_, v) => setMonthlyStaffUsd(v as number)}
                valueLabelDisplay="auto"
              />
            </Box>
            <Box>
              <Typography variant="subtitle2" gutterBottom>
                Monthly platform fee (your plan anchor): ${monthlyPlatformUsd}
              </Typography>
              <Slider
                min={0}
                max={1200}
                step={10}
                value={monthlyPlatformUsd}
                onChange={(_, v) => setMonthlyPlatformUsd(v as number)}
                valueLabelDisplay="auto"
              />
            </Box>
            <Box>
              <Typography variant="subtitle2" gutterBottom>
                Askable usage: ${askablePerMinute.toFixed(2)} / minute
              </Typography>
              <Slider
                min={0.01}
                max={0.05}
                step={0.01}
                value={askablePerMinute}
                onChange={(_, v) => setAskablePerMinute(v as number)}
                valueLabelDisplay="auto"
                valueLabelFormat={(v) => `$${v.toFixed(2)}`}
              />
            </Box>
        </Stack>
        <Stack spacing={1.5} sx={{ flex: { md: '1 1 38%' }, minWidth: 0, height: '100%', justifyContent: 'center' }}>
            <Box sx={{ p: 2, borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
              <Typography variant="caption" color="text.secondary">
                Estimated monthly AI spend
              </Typography>
              <Typography variant="h5" fontWeight={800}>
                ${monthlyAiUsd.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                ${monthlyPlatformUsd.toLocaleString()} platform + ${monthlyUsageUsd.toLocaleString(undefined, {
                  maximumFractionDigits: 0,
                })}{' '}
                usage
              </Typography>
            </Box>
            <Box sx={{ p: 2, borderRadius: 2, bgcolor: 'action.hover' }}>
              <Typography variant="caption" color="text.secondary">
                Modeled annual savings vs. staff baseline
              </Typography>
              <Typography variant="h5" fontWeight={800} color={annualSavingsUsd >= 0 ? 'success.main' : 'error.main'}>
                {annualSavingsUsd >= 0 ? '+' : ''}
                ${annualSavingsUsd.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                Monthly delta: {monthlySavingsUsd >= 0 ? '+' : ''}
                ${monthlySavingsUsd.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </Typography>
            </Box>
            <Box sx={{ p: 2, borderRadius: 2, border: '1px dashed', borderColor: 'divider' }}>
              <Typography variant="caption" color="text.secondary">
                Platform payback (days)
              </Typography>
              <Typography variant="h5" fontWeight={800}>
                {paybackDays !== null ? `${clamp(Math.round(paybackDays), 1, 3650)} days` : '—'}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                Uses platform fee divided by modeled daily savings. Requires positive monthly savings.
              </Typography>
            </Box>
        </Stack>
      </Stack>
      <Divider />
      <Typography variant="caption" color="text.secondary">
        Labor baseline assumes the staff cost you enter fully maps to the same call volume and handle times. Adjust
        sliders to reflect partial automation or blended teams.
      </Typography>
    </Stack>
  );
}
