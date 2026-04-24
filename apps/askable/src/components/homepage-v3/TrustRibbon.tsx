'use client';

import React from 'react';
import { Box, Link, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import type { HomepageV3SpacingVariant, HomepageV3Sx } from './types';
import { stackGap } from './spacing';

export type TrustRibbonProps = {
  /** e.g. Built for Scale */
  items: string[];
  /** Last segment as link label */
  complianceLinkLabel: string;
  complianceHref: string;
  variant?: HomepageV3SpacingVariant;
  /** Invert for dark hero backgrounds */
  tone?: 'onLight' | 'onDark';
  sx?: HomepageV3Sx;
};

export default function TrustRibbon({
  items,
  complianceLinkLabel,
  complianceHref,
  variant = 'standard',
  tone = 'onLight',
  sx,
}: TrustRibbonProps) {
  const gap = stackGap(variant);
  const isDark = tone === 'onDark';

  return (
    <Box
      sx={[
        (theme) => ({
          py: variant === 'dense' ? 1 : 1.5,
          px: { xs: 2, md: 0 },
          borderTop: '1px solid',
          borderColor: isDark ? alpha(theme.palette.common.white, 0.2) : alpha(theme.palette.divider, 0.9),
          bgcolor: isDark ? alpha(theme.palette.common.black, 0.15) : alpha(theme.palette.background.paper, 0.6),
        }),
        ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
      ]}
    >
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={gap}
        alignItems={{ xs: 'flex-start', sm: 'center' }}
        justifyContent="center"
        flexWrap="wrap"
        useFlexGap
      >
        {items.map((text) => (
          <Typography
            key={text}
            variant="body2"
            sx={{
              fontWeight: 600,
              color: isDark ? alpha('#fff', 0.92) : 'text.secondary',
            }}
          >
            {text}
          </Typography>
        ))}
        <Typography variant="body2" sx={{ color: isDark ? alpha('#fff', 0.75) : 'text.secondary' }}>
          <Link
            href={complianceHref}
            underline="hover"
            sx={{
              fontWeight: 700,
              color: isDark ? 'common.white' : 'primary.main',
            }}
          >
            {complianceLinkLabel}
          </Link>
        </Typography>
      </Stack>
    </Box>
  );
}
