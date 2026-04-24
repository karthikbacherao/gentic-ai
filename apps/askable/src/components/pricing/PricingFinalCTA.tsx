'use client';

import React from 'react';
import NextLink from 'next/link';
import { Box, Button, Container, Link as MuiLink, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import AuraVisualizer from '@/components/homepage-v3/AuraVisualizer';

type CtaContent = typeof import('@/cms/askable-pricing').askablePricingPageContent.finalCta;

type Props = { content: CtaContent };

export default function PricingFinalCTA({ content }: Props) {
  return (
    <Box
      component="section"
      sx={{
        py: { xs: 6, md: 8 },
        position: 'relative',
        overflow: 'hidden',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      }}
    >
      <Box sx={{ position: 'absolute', inset: 0, opacity: 0.14, pointerEvents: 'none', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        <AuraVisualizer size={420} level={0.34} />
      </Box>
      <Container maxWidth="md" sx={{ position: 'relative', zIndex: 1 }}>
        <Stack spacing={2.2} alignItems="center" textAlign="center">
          <Typography variant="h3" sx={{ color: 'common.white', fontWeight: 900, letterSpacing: '-0.02em' }}>{content.title}</Typography>
          <Button component={NextLink} href={content.primaryHref} variant="contained" size="large" sx={{ textTransform: 'none', fontWeight: 900, px: 4, py: 1.4 }}>
            {content.primaryLabel}
          </Button>
          <Typography variant="body2" sx={{ color: alpha('#fff', 0.78) }}>
            Need a custom enterprise quote?{' '}
            <MuiLink component={NextLink} href={content.salesHref} underline="hover" sx={{ color: '#ffffff', fontWeight: 700 }}>
              {content.salesLabel}
            </MuiLink>
          </Typography>
        </Stack>
      </Container>
    </Box>
  );
}
