'use client';

import React from 'react';
import {
  Box,
  Container,
  Slider,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import ValueResolutionSparkline from './ValueResolutionSparkline';

type ValueCms = typeof import('@/cms/askable-homepage-v3').askableHomepageV3ValueArchitecture;

export type HomepageV3ValueArchitectureProps = {
  content: ValueCms;
};

const NAVY = '#0f172a';
const EMERALD = '#059669';

export default function HomepageV3ValueArchitecture({ content }: HomepageV3ValueArchitectureProps) {
  const [monthlyCalls, setMonthlyCalls] = React.useState<number>(Number(content.sliders.monthlyCalls.default));
  const [hourlyRate, setHourlyRate] = React.useState<number>(Number(content.sliders.hourlyStaffRate.default));

  const ahtHours = content.assumedAhtMinutes / 60;
  const annualSavings =
    monthlyCalls * 12 * ahtHours * hourlyRate * content.automationCapturePct;

  return (
    <Box
      component="section"
      sx={{
        py: { xs: 5, md: 8 },
        bgcolor: '#ffffff',
        color: 'text.primary',
        borderTop: (theme) => `1px solid ${alpha(theme.palette.divider, 0.85)}`,
      }}
    >
      <Container maxWidth="lg">
        <Stack spacing={1} sx={{ mb: { xs: 3, md: 4 }, maxWidth: 800 }}>
          <Typography variant="h2" sx={{ fontWeight: 800, letterSpacing: '-0.02em', color: NAVY, fontSize: { xs: '1.65rem', sm: '2rem' } }}>
            {content.title}
          </Typography>
          <Typography variant="body1" sx={{ color: 'text.secondary', lineHeight: 1.65 }}>
            {content.subtitle}
          </Typography>
        </Stack>

        <Stack direction={{ xs: 'column', md: 'row' }} spacing={3} alignItems="stretch">
          <Box
            sx={{
              flex: { md: '1 1 50%' },
              p: 3,
              borderRadius: 3,
              border: `1px solid ${alpha(NAVY, 0.12)}`,
              boxShadow: `0 8px 32px ${alpha(NAVY, 0.06)}`,
              bgcolor: alpha(NAVY, 0.02),
            }}
          >
            <Typography variant="overline" sx={{ fontWeight: 800, color: NAVY, letterSpacing: 0.12 }}>
              ROI calculator
            </Typography>
            <Stack spacing={2.5} sx={{ mt: 2 }}>
              <Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, color: NAVY }} gutterBottom>
                  Monthly call volume: {monthlyCalls.toLocaleString()}
                </Typography>
                <Slider
                  min={content.sliders.monthlyCalls.min}
                  max={content.sliders.monthlyCalls.max}
                  step={100}
                  value={monthlyCalls}
                  onChange={(_, v) => setMonthlyCalls(v as number)}
                  valueLabelDisplay="auto"
                  sx={{ color: EMERALD }}
                />
              </Box>
              <Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, color: NAVY }} gutterBottom>
                  Current hourly staff rate: ${hourlyRate}/hr
                </Typography>
                <Slider
                  min={content.sliders.hourlyStaffRate.min}
                  max={content.sliders.hourlyStaffRate.max}
                  step={1}
                  value={hourlyRate}
                  onChange={(_, v) => setHourlyRate(v as number)}
                  valueLabelDisplay="auto"
                  valueLabelFormat={(v) => `$${v}`}
                  sx={{ color: EMERALD }}
                />
              </Box>
              <Box sx={{ pt: 1 }}>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                  {content.savingsLabel}
                </Typography>
                <Typography
                  variant="h3"
                  sx={{
                    mt: 0.5,
                    fontWeight: 900,
                    color: EMERALD,
                    letterSpacing: '-0.02em',
                    fontSize: { xs: '2rem', sm: '2.5rem' },
                  }}
                >
                  ${Math.round(annualSavings).toLocaleString()}
                </Typography>
                <Typography variant="caption" sx={{ display: 'block', mt: 1.5, color: 'text.secondary', lineHeight: 1.5 }}>
                  {content.calculatorFootnote}
                </Typography>
              </Box>
            </Stack>
          </Box>

          <Stack spacing={3} sx={{ flex: { md: '1 1 50%' }, minWidth: 0 }}>
            <Box
              sx={{
                borderRadius: 3,
                border: `1px solid ${alpha(NAVY, 0.12)}`,
                overflow: 'hidden',
                bgcolor: alpha('#ffffff', 0.95),
              }}
            >
              <Typography variant="subtitle2" sx={{ px: 2, py: 1.5, fontWeight: 800, color: NAVY, bgcolor: alpha(NAVY, 0.04) }}>
                {content.comparisonTitle}
              </Typography>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 800, color: NAVY }}>Metric</TableCell>
                    <TableCell sx={{ fontWeight: 800, color: NAVY }}>Traditional</TableCell>
                    <TableCell sx={{ fontWeight: 800, color: EMERALD }}>Askable AI</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {content.comparisonRows.map((row) => (
                    <TableRow key={row.metric}>
                      <TableCell sx={{ fontWeight: 600 }}>{row.metric}</TableCell>
                      <TableCell>{row.traditional}</TableCell>
                      <TableCell sx={{ fontWeight: 700, color: NAVY }}>{row.askable}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Box>

            <ValueResolutionSparkline title={content.chartTitle} caption={content.chartCaption} accent={EMERALD} />
          </Stack>
        </Stack>
      </Container>
    </Box>
  );
}
