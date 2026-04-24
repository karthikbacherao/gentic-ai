'use client';

import React from 'react';
import { Box, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';

/** Indexed resolution curve (illustrative) — upward trend */
const Y_FRAC = [0.78, 0.7, 0.62, 0.52, 0.42, 0.3, 0.22];

type Props = {
  title: string;
  caption: string;
  accent?: string;
};

export default function ValueResolutionSparkline({ title, caption, accent = '#059669' }: Props) {
  const w = 320;
  const h = 120;
  const pad = 14;
  const innerW = w - pad * 2;
  const innerH = h - pad * 2;
  const pointsAttr = Y_FRAC.map((yf, i) => {
    const px = pad + (i / (Y_FRAC.length - 1)) * innerW;
    const py = pad + yf * innerH;
    return `${px},${py}`;
  }).join(' ');

  return (
    <Box>
      <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#0f172a', mb: 1 }}>
        {title}
      </Typography>
      <Box
        component="svg"
        viewBox={`0 0 ${w} ${h}`}
        sx={{
          width: '100%',
          maxWidth: 360,
          height: h,
          borderRadius: 2,
          border: '1px solid',
          borderColor: (theme) => alpha(theme.palette.divider, 0.9),
          bgcolor: (theme) => alpha(theme.palette.common.white, 0.9),
        }}
        aria-hidden
      >
        <polyline
          fill="none"
          stroke={accent}
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          points={pointsAttr}
        />
      </Box>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1, lineHeight: 1.45 }}>
        {caption}
      </Typography>
    </Box>
  );
}
