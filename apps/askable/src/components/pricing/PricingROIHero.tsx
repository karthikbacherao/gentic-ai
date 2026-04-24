'use client';

import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Box,
  Container,
  Stack,
  Paper,
  Slider,
  TextField,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { calculateRoi } from '@/lib/pricing/roi';

type HeroContent = typeof import('@/cms/askable-pricing').askablePricingPageContent.hero;

type Props = { content: HeroContent };

export default function PricingROIHero({ content }: Props) {
  const [monthlyCalls, setMonthlyCalls] = React.useState<number>(Number(content.callVolume.default));
  const [hourlyRate, setHourlyRate] = React.useState<number>(Number(content.hourlyRate.default));

  const roi = calculateRoi({
    monthlyCalls,
    hourlyRate,
    averageHandleTimeMinutes: 6,
    automationRate: 0.8,
    monthlyInvestment: content.investmentBaseMonthly,
  });

  const annualSavingsRounded = Math.max(0, Math.round(roi.annualSavings));

  return (
    <Box
      component="section"
      sx={{
        minHeight: { xs: 'auto', md: '80vh' },
        display: 'flex',
        alignItems: 'center',
        py: { xs: 5, md: 8 },
        background: 'transparent',
      }}
    >
      <Container maxWidth="lg">
        <Paper
          elevation={0}
          sx={{
            p: { xs: 2.5, md: 4 },
            borderRadius: 3,
            border: '1px solid',
            borderColor: alpha('#4f46e5', 0.2),
            bgcolor: alpha('#ffffff', 0.9),
            color: '#0f172a',
          }}
        >
          <Stack spacing={3}>
            <Box>
              <Typography variant="h2" sx={{ fontWeight: 900, letterSpacing: '-0.02em', fontSize: { xs: '1.9rem', md: '2.5rem' } }}>
                {content.title}
              </Typography>
              <Typography variant="body1" sx={{ mt: 1, color: '#475569', maxWidth: 780 }}>
                {content.subtitle}
              </Typography>
            </Box>

            <Stack direction={{ xs: 'column', md: 'row' }} spacing={3}>
              <Stack spacing={2.5} sx={{ flex: 1 }}>
                <Box>
                  <Typography variant="subtitle2" sx={{ color: '#334155', mb: 0.5 }}>
                    Monthly Call Volume
                  </Typography>
                  <Slider
                    value={monthlyCalls}
                    min={content.callVolume.min}
                    max={content.callVolume.max}
                    step={100}
                    onChange={(_, v) => setMonthlyCalls(v as number)}
                    sx={{ color: '#4f46e5' }}
                  />
                  <TextField
                    value={monthlyCalls}
                    type="number"
                    onChange={(e) => setMonthlyCalls(Math.max(content.callVolume.min, Math.min(content.callVolume.max, Number(e.target.value) || 0)))}
                    size="small"
                    fullWidth
                    sx={{ mt: 1, '& .MuiInputBase-root': { bgcolor: alpha('#ffffff', 0.95), color: '#0f172a' } }}
                  />
                </Box>

                <Box>
                  <Typography variant="subtitle2" sx={{ color: '#334155', mb: 0.5 }}>
                    Current Cost per Human Hour ($)
                  </Typography>
                  <Slider
                    value={hourlyRate}
                    min={content.hourlyRate.min}
                    max={content.hourlyRate.max}
                    step={1}
                    onChange={(_, v) => setHourlyRate(v as number)}
                    sx={{ color: '#4f46e5' }}
                  />
                  <TextField
                    value={hourlyRate}
                    type="number"
                    onChange={(e) => setHourlyRate(Math.max(content.hourlyRate.min, Math.min(content.hourlyRate.max, Number(e.target.value) || 0)))}
                    size="small"
                    fullWidth
                    sx={{ mt: 1, '& .MuiInputBase-root': { bgcolor: alpha('#ffffff', 0.95), color: '#0f172a' } }}
                  />
                </Box>
              </Stack>

              <Stack spacing={1} sx={{ flex: 1, justifyContent: 'center' }}>
                <Typography variant="overline" sx={{ color: '#64748b', fontWeight: 700 }}>
                  Annual Savings
                </Typography>
                <Typography variant="h2" sx={{ fontWeight: 900, color: '#10b981', letterSpacing: '-0.03em', fontSize: { xs: '2.1rem', md: '3rem' } }}>
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={annualSavingsRounded}
                      initial={{ opacity: 0, y: 12, scale: 0.985 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -10, scale: 1.01 }}
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      style={{ display: 'inline-block' }}
                    >
                      ${annualSavingsRounded.toLocaleString()}
                    </motion.span>
                  </AnimatePresence>
                </Typography>
                <Typography variant="body1" sx={{ color: '#334155' }}>
                  Total Monthly Savings: ${Math.round(roi.monthlySavings).toLocaleString()}
                </Typography>
                <Typography variant="body2" sx={{ color: '#4f46e5', fontWeight: 700 }}>
                  {roi.paybackDays ? `This investment pays for itself in ${Math.max(1, Math.round(roi.paybackDays))} days.` : 'Payback period unavailable for current inputs.'}
                </Typography>
              </Stack>
            </Stack>
          </Stack>
        </Paper>
      </Container>
    </Box>
  );
}
