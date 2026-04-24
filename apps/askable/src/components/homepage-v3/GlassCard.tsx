'use client';

import React from 'react';
import { Box } from '@mui/material';
import { alpha } from '@mui/material/styles';
import type { HomepageV3SpacingVariant, HomepageV3Sx } from './types';

export type GlassCardProps = {
  children: React.ReactNode;
  variant?: HomepageV3SpacingVariant;
  /** Padding inside the card (MUI spacing) */
  padding?: number;
  /** Stronger blur for hero-style panels */
  display?: 'default' | 'emphasis';
  sx?: HomepageV3Sx;
};

export default function GlassCard({
  children,
  variant = 'standard',
  padding,
  display = 'default',
  sx,
}: GlassCardProps) {
  const p =
    padding ??
    (variant === 'dense' ? 2 : variant === 'compact' ? 2.5 : 3);

  const blur = display === 'emphasis' ? 18 : 12;

  return (
    <Box
      sx={[
        (theme) => {
          const fill =
            theme.palette.mode === 'dark'
              ? alpha(theme.palette.common.white, 0.06)
              : alpha(theme.palette.common.white, 0.58);
          const stroke = `linear-gradient(135deg, ${alpha(theme.palette.primary.main, 0.65)}, ${alpha(
            theme.palette.secondary.main,
            0.45,
          )})`;
          return {
            position: 'relative',
            borderRadius: 3,
            p,
            backdropFilter: `saturate(140%) blur(${blur}px)`,
            WebkitBackdropFilter: `saturate(140%) blur(${blur}px)`,
            background: `${fill} padding-box, ${stroke} border-box`,
            border: '1px solid transparent',
            boxShadow:
              theme.palette.mode === 'dark'
                ? `0 12px 40px ${alpha(theme.palette.common.black, 0.45)}`
                : `0 12px 40px ${alpha(theme.palette.common.black, 0.08)}`,
          };
        },
        ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
      ]}
    >
      {children}
    </Box>
  );
}
