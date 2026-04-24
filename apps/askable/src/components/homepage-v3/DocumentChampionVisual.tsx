'use client';

import React from 'react';
import { Box, LinearProgress, Stack, Typography } from '@mui/material';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import HubIcon from '@mui/icons-material/Hub';
import { alpha, keyframes } from '@mui/material/styles';
import type { HomepageV3SpacingVariant, HomepageV3Sx } from './types';
import { stackGap } from './spacing';

const floatIn = keyframes`
  from { opacity: 0; transform: translateY(12px) scale(0.96); }
  to { opacity: 1; transform: translateY(0) scale(1); }
`;

const pulseLine = keyframes`
  0% { stroke-dashoffset: 24; opacity: 0.35; }
  50% { opacity: 1; }
  100% { stroke-dashoffset: 0; opacity: 0.65; }
`;

export type DocumentChampionVisualProps = {
  variant?: HomepageV3SpacingVariant;
  /** Auto-play ingestion demo */
  autoPlay?: boolean;
  headline?: string;
  subheadline?: string;
  sx?: HomepageV3Sx;
};

export default function DocumentChampionVisual({
  variant = 'standard',
  autoPlay = true,
  headline = 'From PDF to persona in 60 minutes',
  subheadline = 'Drag manuals, FAQs, and policies — we structure them into a grounded knowledge graph for your agent.',
  sx,
}: DocumentChampionVisualProps) {
  const gap = stackGap(variant);
  const [phase, setPhase] = React.useState(0);

  React.useEffect(() => {
    if (!autoPlay) return;
    const id = window.setInterval(() => {
      setPhase((p) => (p + 1) % 4);
    }, 1400);
    return () => window.clearInterval(id);
  }, [autoPlay]);

  const showPdf = phase >= 0;
  const showProgress = phase >= 1;
  const showGraph = phase >= 2;

  const nodes = [
    { x: 72, y: 38, label: 'Policy' },
    { x: 130, y: 72, label: 'SKU' },
    { x: 48, y: 88, label: 'FAQ' },
    { x: 108, y: 28, label: 'Fees' },
  ] as const;
  const edges = [
    [0, 1],
    [0, 2],
    [1, 3],
    [2, 3],
  ] as const;

  return (
    <Stack spacing={gap} sx={sx}>
      <Box>
        <Typography variant="h6" fontWeight={800}>
          {headline}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, maxWidth: 560 }}>
          {subheadline}
        </Typography>
      </Box>

      <Stack
        direction={{ xs: 'column', md: 'row' }}
        spacing={variant === 'dense' ? 2 : 3}
        alignItems="stretch"
      >
        <Box
          sx={(theme) => ({
            flex: 1,
            minHeight: 200,
            borderRadius: 3,
            border: '2px dashed',
            borderColor: alpha(theme.palette.primary.main, 0.35),
            bgcolor: alpha(theme.palette.primary.main, 0.04),
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 1.5,
            animation: showPdf ? `${floatIn} 0.6s ease` : 'none',
          })}
        >
          <PictureAsPdfIcon color="error" sx={{ fontSize: 48, opacity: showPdf ? 1 : 0.3 }} />
          <Typography variant="body2" fontWeight={700}>
            Drop PDFs, DOCX, or URLs
          </Typography>
          {showProgress && (
            <Box sx={{ width: '78%', mt: 1 }}>
              <LinearProgress />
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.75 }}>
                Chunking · entity extraction · graph edges
              </Typography>
            </Box>
          )}
        </Box>

        <Box
          sx={(theme) => ({
            flex: 1.1,
            minHeight: 200,
            borderRadius: 3,
            border: '1px solid',
            borderColor: 'divider',
            bgcolor: theme.palette.mode === 'dark' ? 'grey.900' : 'grey.50',
            position: 'relative',
            overflow: 'hidden',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          })}
        >
          {!showGraph && (
            <Stack alignItems="center" spacing={1} sx={{ opacity: 0.45 }}>
              <HubIcon fontSize="large" color="primary" />
              <Typography variant="caption" color="text.secondary">
                Knowledge graph preview
              </Typography>
            </Stack>
          )}
          {showGraph && (
            <Box
              component="svg"
              viewBox="0 0 180 120"
              sx={{
                width: '100%',
                maxWidth: 360,
                height: 220,
                animation: `${floatIn} 0.55s ease`,
              }}
              aria-hidden
            >
              {edges.map(([from, to], idx) => {
                const a = nodes[from];
                const b = nodes[to];
                return (
                  <line
                    key={`${from}-${to}`}
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke="rgba(25, 118, 210, 0.35)"
                    strokeWidth={1}
                    strokeDasharray="6 6"
                    style={{
                      animation: `${pulseLine} 1.8s ease-in-out infinite`,
                      animationDelay: `${idx * 0.15}s`,
                    }}
                  />
                );
              })}
              {nodes.map((n) => (
                <g key={n.label}>
                  <circle cx={n.x} cy={n.y} r={14} fill="rgba(25,118,210,0.12)" stroke="rgba(25,118,210,0.55)" />
                  <text
                    x={n.x}
                    y={n.y + 4}
                    textAnchor="middle"
                    fill="#0d47a1"
                    fontSize={9}
                    fontWeight={700}
                    fontFamily="inherit"
                  >
                    {n.label}
                  </text>
                </g>
              ))}
            </Box>
          )}
        </Box>
      </Stack>
    </Stack>
  );
}
