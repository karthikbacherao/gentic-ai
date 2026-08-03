'use client';

import React from 'react';
import NextLink from 'next/link';
import { Box, Button, Chip, Container, Grid, Stack, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';

type PricingContent = typeof import('@/cms/askable-pricing').askablePricingPageContent.pricing;

type Props = { content: PricingContent };

export default function PricingUsageGrid({ content }: Props) {
  const [billing, setBilling] = React.useState<'monthly' | 'annual'>('monthly');
  const annualFactor = 1 - content.annualDiscountPct / 100;

  return (
    <Box
      component="section"
      sx={{
        py: { xs: 5, md: 8 },
        background:
          'linear-gradient(135deg, rgba(102,126,234,0.2) 0%, rgba(118,75,162,0.16) 45%, rgba(168,85,247,0.14) 100%)',
      }}
    >
      <Container maxWidth="lg">
        <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" spacing={2} sx={{ mb: 3 }}>
          <Box>
            <Typography variant="h3" sx={{ fontWeight: 800, letterSpacing: '-0.02em' }}>{content.title}</Typography>
            <Typography variant="body1" color="text.secondary" sx={{ mt: 0.5 }}>{content.subtitle}</Typography>
          </Box>
          <ToggleButtonGroup exclusive value={billing} onChange={(_, v) => v && setBilling(v)} size="small">
            <ToggleButton value="monthly">Monthly</ToggleButton>
            <ToggleButton value="annual">Annual (-20%)</ToggleButton>
          </ToggleButtonGroup>
        </Stack>

        <Grid container spacing={3}>
          {content.tiers.map((tier) => {
            const base = billing === 'annual' ? Math.round(tier.baseMonthly * 12 * annualFactor) : tier.baseMonthly;
            const suffix = billing === 'annual' ? '/yr' : '/mo';
            return (
              <Grid key={tier.id} size={{ xs: 12, md: 4 }}>
                <Box
                  sx={{
                    height: '100%',
                    p: 3,
                    borderRadius: 3,
                    bgcolor: alpha('#ffffff', 0.96),
                    border: tier.recommended ? '2px solid #6366f1' : '1px solid',
                    borderColor: tier.recommended ? '#6366f1' : 'divider',
                    boxShadow: tier.recommended
                      ? `0 0 0 3px ${alpha('#6366f1', 0.24)}, 0 24px 48px ${alpha('#6366f1', 0.22)}`
                      : `0 10px 28px ${alpha('#0f172a', 0.08)}`,
                    position: 'relative',
                  }}
                >
                  {tier.recommended && <Chip label="Most Popular" color="primary" size="small" sx={{ position: 'absolute', top: 14, right: 14, fontWeight: 800 }} />}
                  <Typography variant="overline" color="text.secondary" sx={{ fontWeight: 700 }}>{tier.name}</Typography>
                  <Typography variant="h4" sx={{ mt: 1, fontWeight: 900 }}>${base.toLocaleString()}<Typography component="span" sx={{ ml: 0.5, fontSize: '1rem', fontWeight: 700, color: 'text.secondary' }}>{suffix}</Typography></Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{tier.tagline}</Typography>
                  {tier.perMinute > 0 && (
                    <Typography variant="subtitle2" sx={{ mt: 1, fontWeight: 800, color: '#0f172a' }}>
                      + ${tier.perMinute.toFixed(2)}/min
                    </Typography>
                  )}
                  <Stack spacing={1} sx={{ my: 2.5 }}>
                    {tier.features.map((f) => (
                      <Typography key={f} variant="body2" color="text.secondary">• {f}</Typography>
                    ))}
                  </Stack>
                  <Button variant="contained" fullWidth component={NextLink} href="/signup" sx={{ textTransform: 'none', fontWeight: 800 }}>
                    Start Free Trial
                  </Button>
                </Box>
              </Grid>
            );
          })}
        </Grid>

        <Stack spacing={1.5} alignItems="center" sx={{ mt: 4 }}>
          <Typography
            variant="body1"
            sx={{ fontWeight: 700, color: 'text.primary', textAlign: 'center' }}
          >
            {content.avatarAddOn.line}
          </Typography>
          <Button
            variant="contained"
            component={NextLink}
            href={content.avatarAddOn.ctaHref}
            sx={{ textTransform: 'none', fontWeight: 800, px: 3 }}
          >
            {content.avatarAddOn.ctaLabel}
          </Button>
        </Stack>
      </Container>
    </Box>
  );
}
