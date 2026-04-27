'use client';

import React from 'react';
import { Box, Card, CardContent, Container, MenuItem, Slider, Stack, TextField, Typography } from '@mui/material';
import { calculateRoi } from '@/lib/pricing/roi';
import { askablePricingPageContent } from '@/cms/askable-pricing';

type Tier = (typeof askablePricingPageContent.pricing.tiers)[number];

export default function BillEstimator() {
  const [minutes, setMinutes] = React.useState(10000);
  const [hourlyRate, setHourlyRate] = React.useState(28);
  const [tierId, setTierId] = React.useState<Tier['id']>('build');

  const selectedTier = askablePricingPageContent.pricing.tiers.find((tier) => tier.id === tierId) ?? askablePricingPageContent.pricing.tiers[1];
  const monthlyCost = selectedTier.baseMonthly + minutes * selectedTier.perMinute;
  const annualCost = monthlyCost * 12;

  const roi = calculateRoi({
    monthlyCalls: minutes,
    hourlyRate,
    averageHandleTimeMinutes: 6,
    automationRate: 0.8,
    monthlyInvestment: monthlyCost,
  });

  const annualSavings = Math.max(0, Math.round(roi.annualSavings));
  const netAnnualImpact = annualSavings - Math.round(annualCost);

  return (
    <Box component="section" sx={{ py: { xs: 5, md: 7 }, bgcolor: 'transparent' }}>
      <Container maxWidth="lg">
        <Card sx={{ borderRadius: 3, border: '1px solid #dbeafe', boxShadow: 'none' }}>
          <CardContent sx={{ p: { xs: 2.4, md: 3 } }}>
            <Stack spacing={2.2}>
              <Typography variant="h4" sx={{ color: '#0f172a', fontWeight: 850 }}>
                Bill Estimator
              </Typography>
              <Typography sx={{ color: '#475569', maxWidth: 920 }}>
                Estimate monthly platform cost and compare it against modeled annual savings. For example, if you handle
                10,000 minutes/month on Build, this gives immediate price-to-value visibility for finance reviews.
              </Typography>

              <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
                <Stack spacing={1.3} sx={{ flex: 1 }}>
                  <TextField
                    select
                    label="Plan"
                    value={tierId}
                    onChange={(e) => setTierId(e.target.value as Tier['id'])}
                    size="small"
                  >
                    {askablePricingPageContent.pricing.tiers.map((tier) => (
                      <MenuItem key={tier.id} value={tier.id}>
                        {tier.name} (${tier.baseMonthly}/mo + ${tier.perMinute.toFixed(2)}/min)
                      </MenuItem>
                    ))}
                  </TextField>

                  <Typography sx={{ color: '#334155', fontWeight: 700, fontSize: 13.5 }}>
                    Monthly voice minutes: {minutes.toLocaleString()}
                  </Typography>
                  <Slider
                    value={minutes}
                    min={500}
                    max={50000}
                    step={100}
                    onChange={(_, value) => setMinutes(value as number)}
                    sx={{ color: '#4f46e5' }}
                  />

                  <Typography sx={{ color: '#334155', fontWeight: 700, fontSize: 13.5 }}>
                    Current cost per human hour: ${hourlyRate}
                  </Typography>
                  <Slider
                    value={hourlyRate}
                    min={15}
                    max={60}
                    step={1}
                    onChange={(_, value) => setHourlyRate(value as number)}
                    sx={{ color: '#4f46e5' }}
                  />
                </Stack>

                <Stack spacing={0.8} sx={{ flex: 1, justifyContent: 'center' }}>
                  <Metric label="Estimated monthly bill" value={`$${Math.round(monthlyCost).toLocaleString()}`} />
                  <Metric label="Estimated annual platform spend" value={`$${Math.round(annualCost).toLocaleString()}`} />
                  <Metric label="Modeled annual savings" value={`$${annualSavings.toLocaleString()}`} highlight="#059669" />
                  <Metric
                    label="Net annual impact (savings - spend)"
                    value={`${netAnnualImpact >= 0 ? '+' : '-'}$${Math.abs(netAnnualImpact).toLocaleString()}`}
                    highlight={netAnnualImpact >= 0 ? '#059669' : '#b91c1c'}
                  />
                </Stack>
              </Stack>
            </Stack>
          </CardContent>
        </Card>
      </Container>
    </Box>
  );
}

function Metric({ label, value, highlight = '#0f172a' }: { label: string; value: string; highlight?: string }) {
  return (
    <Box sx={{ borderRadius: 2, border: '1px solid #e2e8f0', px: 1.3, py: 1 }}>
      <Typography sx={{ color: '#64748b', fontSize: 12.5 }}>{label}</Typography>
      <Typography sx={{ color: highlight, fontWeight: 850, fontSize: '1.2rem', lineHeight: 1.2 }}>{value}</Typography>
    </Box>
  );
}

