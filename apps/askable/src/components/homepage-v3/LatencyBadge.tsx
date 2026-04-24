'use client';

import React from 'react';
import { Box, Chip, Typography } from '@mui/material';
import { keyframes, alpha } from '@mui/material/styles';
import type { HomepageV3SpacingVariant, HomepageV3Sx } from './types';

const pulse = keyframes`
  0% { transform: scale(1); opacity: 0.85; }
  50% { transform: scale(1.04); opacity: 1; }
  100% { transform: scale(1); opacity: 0.85; }
`;

export type LatencyBadgeProps = {
  latencyMs: number;
  variant?: HomepageV3SpacingVariant;
  /** "demo" shows a subtle disclaimer in aria; "live" for measured paths */
  mode?: 'demo' | 'live';
  /** Marketing chip vs monospace technical readout (e.g. engagement demo card) */
  labelStyle?: 'marketing' | 'technical';
  sx?: HomepageV3Sx;
};

export default function LatencyBadge({
  latencyMs,
  variant = 'standard',
  mode = 'demo',
  labelStyle = 'marketing',
  sx,
}: LatencyBadgeProps) {
  const rounded = Math.round(Math.max(0, latencyMs));
  const size = variant === 'dense' ? 'small' : 'medium';
  const technical = labelStyle === 'technical';

  return (
    <Chip
      size={size}
      component="div"
      role="status"
      aria-live="polite"
      aria-label={
        mode === 'demo'
          ? `Demonstration latency about ${rounded} milliseconds`
          : `Current latency ${rounded} milliseconds`
      }
      sx={[
        (theme) => ({
          fontWeight: 700,
          borderRadius: technical ? 1 : 999,
          pl: variant === 'dense' ? 1 : technical ? 1.25 : 1.25,
          pr: variant === 'dense' ? 1 : technical ? 1.25 : 1.25,
          py: technical ? 0.25 : 0,
          border: '1px solid',
          borderColor: alpha(theme.palette.primary.main, technical ? 0.55 : 0.35),
          bgcolor: alpha(theme.palette.primary.main, technical ? 0.14 : 0.08),
          animation: technical ? 'none' : `${pulse} 2.4s ease-in-out infinite`,
          '& .MuiChip-label': { px: 0.5 },
        }),
        ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
      ]}
      label={
        <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
          {!technical && (
            <Box
              component="span"
              sx={(theme) => ({
                width: 8,
                height: 8,
                borderRadius: '50%',
                bgcolor: mode === 'live' ? 'success.main' : 'primary.main',
                boxShadow: `0 0 0 4px ${alpha(theme.palette.primary.main, 0.2)}`,
              })}
            />
          )}
          <Typography
            component="span"
            variant="caption"
            sx={{
              fontWeight: technical ? 700 : 800,
              letterSpacing: 0.02,
              fontFamily: technical
                ? 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace'
                : undefined,
              textTransform: 'none',
              fontSize: technical ? '0.75rem' : undefined,
            }}
          >
            {technical
              ? `Live Latency: ${rounded}ms`
              : `${mode === 'live' ? 'Live latency' : 'Current latency'}: ${rounded}ms`}
          </Typography>
        </Box>
      }
    />
  );
}
