'use client';

import React from 'react';
import NextLink from 'next/link';
import {
  Box,
  Button,
  Chip,
  Container,
  Divider,
  Grid,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';

type PricingCms = typeof import('@/cms/askable-homepage-v3').askableHomepageV3PricingPreview;

export type HomepageV3PricingPreviewProps = {
  content: PricingCms;
};

const EMERALD = '#059669';

export default function HomepageV3PricingPreview({ content }: HomepageV3PricingPreviewProps) {
  const [billing, setBilling] = React.useState<'monthly' | 'annual'>('monthly');
  const discount = 1 - content.annualDiscountPct / 100;

  const displayPrice = (monthly: number) => {
    if (billing === 'monthly') return monthly;
    return Math.round(monthly * 12 * discount);
  };

  const priceSuffix = billing === 'monthly' ? '/mo' : '/yr';

  return (
    <Box
      component="section"
      sx={{
        minHeight: '100vh',
        py: { xs: 6, md: 8 },
        display: 'flex',
        alignItems: 'center',
        backgroundColor: '#edf3ff',
        backgroundImage: `
          radial-gradient(circle at 14% 18%, ${alpha('#818cf8', 0.22)} 0%, transparent 36%),
          radial-gradient(circle at 85% 26%, ${alpha('#60a5fa', 0.2)} 0%, transparent 38%),
          radial-gradient(circle at 52% 92%, ${alpha('#a78bfa', 0.18)} 0%, transparent 34%),
          linear-gradient(180deg, #eef4ff 0%, #dbe7ff 52%, #eef4ff 100%)
        `,
      }}
    >
      <Container maxWidth="lg">
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }} justifyContent="space-between" sx={{ mb: 3 }}>
          <Stack spacing={1} sx={{ maxWidth: 720 }}>
            <Typography variant="h2" sx={{ fontWeight: 800, letterSpacing: '-0.02em', fontSize: { xs: '1.65rem', sm: '2rem' } }}>
              {content.title}
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ lineHeight: 1.65 }}>
              {content.subtitle}
            </Typography>
          </Stack>
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
            <Chip label={content.trustBadge} color="success" variant="outlined" sx={{ fontWeight: 800 }} />
            <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
              {content.usageLabel}
            </Typography>
            <ToggleButtonGroup
              exclusive
              size="small"
              value={billing}
              onChange={(_, v) => v && setBilling(v)}
              aria-label="Billing period"
            >
              <ToggleButton value="monthly" sx={{ textTransform: 'none', fontWeight: 800, px: 1.5 }}>
                {content.billingToggle.monthly}
              </ToggleButton>
              <ToggleButton value="annual" sx={{ textTransform: 'none', fontWeight: 800, px: 1.5 }}>
                {content.billingToggle.annual} (−{content.annualDiscountPct}%)
              </ToggleButton>
            </ToggleButtonGroup>
          </Stack>
        </Stack>

        <Grid container spacing={3} sx={{ mb: 4 }}>
          {content.tiers.map((tier) => {
            const popular = tier.popular;
            const price = displayPrice(tier.priceMonthly);
            return (
              <Grid key={tier.id} size={{ xs: 12, md: 4 }}>
                <Box
                  sx={{
                    height: '100%',
                    p: 2.75,
                    borderRadius: 3,
                    position: 'relative',
                    overflow: 'hidden',
                    bgcolor: alpha('#ffffff', 0.92),
                    border: 'none',
                    boxShadow: 'none',
                    ...(popular && {
                      p: '2px',
                      background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 55%, #a855f7 100%)',
                    }),
                  }}
                >
                  <Box
                    sx={{
                      borderRadius: 2.7,
                      bgcolor: alpha('#ffffff', 0.96),
                      p: 2.75,
                      height: '100%',
                    }}
                  >
                  {popular && (
                    <Chip
                      label="Most popular"
                      size="small"
                      sx={{
                        position: 'absolute',
                        top: 12,
                        right: 12,
                        fontWeight: 900,
                        bgcolor: alpha('#4f46e5', 0.12),
                        color: '#4338ca',
                        border: `1px solid ${alpha('#4f46e5', 0.35)}`,
                      }}
                    />
                  )}
                  <Typography variant="overline" sx={{ fontWeight: 900, color: 'text.secondary' }}>
                    {tier.name}
                  </Typography>
                  <Stack direction="row" alignItems="baseline" spacing={0.5} sx={{ mt: 1 }}>
                    <Typography variant="h3" sx={{ fontWeight: 900, letterSpacing: '-0.03em' }}>
                      ${price.toLocaleString()}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" fontWeight={700}>
                      {priceSuffix}
                    </Typography>
                  </Stack>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, fontWeight: 600 }}>
                    {tier.blurb}
                  </Typography>
                  {tier.perMinute > 0 && (
                    <Typography variant="body2" sx={{ mt: 1, fontWeight: 800, color: '#0f172a' }}>
                      + ${tier.perMinute.toFixed(2)}/min usage
                    </Typography>
                  )}
                  <Divider sx={{ my: 2 }} />
                  <Stack spacing={1}>
                    {tier.bullets.map((b) => (
                      <Typography key={b} variant="body2" sx={{ fontWeight: 600, color: 'text.secondary' }}>
                        · {b}
                      </Typography>
                    ))}
                  </Stack>
                  </Box>
                </Box>
              </Grid>
            );
          })}
        </Grid>

        <Stack spacing={1.5} alignItems="center" sx={{ mb: 3 }}>
          <Typography
            variant="body1"
            sx={{ fontWeight: 700, color: 'text.primary', textAlign: 'center' }}
          >
            {content.avatarAddOn.line}
          </Typography>
          <Button
            component={NextLink}
            href={content.avatarAddOn.ctaHref}
            variant="contained"
            size="large"
            sx={{
              textTransform: 'none',
              fontWeight: 900,
              px: 4,
              py: 1.25,
              borderRadius: 2,
            }}
          >
            {content.avatarAddOn.ctaLabel}
          </Button>
        </Stack>

        <Button
          component={NextLink}
          href={content.ctaHref}
          variant="outlined"
          size="large"
          sx={{
            textTransform: 'none',
            fontWeight: 900,
            px: 4,
            py: 1.5,
            borderRadius: 2,
          }}
        >
          {content.ctaLabel}
        </Button>
      </Container>
    </Box>
  );
}
