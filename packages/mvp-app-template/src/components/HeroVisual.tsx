'use client';

import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { buildHeroVisualSpec } from '@/lib/hero-visual';

type Props = {
  seed: string;
  caption?: string;
};

export function HeroVisual({ seed, caption }: Props) {
  const spec = buildHeroVisualSpec(seed);

  return (
    <Box
      aria-hidden
      sx={{
        position: 'relative',
        width: '100%',
        minHeight: { xs: 220, md: 320 },
        overflow: 'hidden',
        background: `linear-gradient(145deg, ${spec.gradientFrom} 0%, ${spec.gradientVia} 48%, ${spec.gradientTo} 100%)`,
        animation: 'landingHeroShift 14s ease-in-out infinite alternate',
        '@keyframes landingHeroShift': {
          '0%': { filter: 'hue-rotate(0deg) saturate(1)' },
          '100%': { filter: 'hue-rotate(12deg) saturate(1.08)' },
        },
      }}
    >
      <Box
        sx={{
          position: 'absolute',
          width: '55%',
          height: '70%',
          top: '-10%',
          right: '-8%',
          borderRadius: '50%',
          background: spec.orbA,
          filter: 'blur(8px)',
        }}
      />
      <Box
        sx={{
          position: 'absolute',
          width: '48%',
          height: '58%',
          bottom: '-16%',
          left: '-6%',
          borderRadius: '42% 58% 60% 40%',
          background: spec.orbB,
          filter: 'blur(6px)',
        }}
      />
      <Box sx={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', zIndex: 1 }}>
        <Box sx={{ textAlign: 'center', px: 2 }}>
          <Typography
            sx={{
              fontSize: { xs: '4rem', md: '5.5rem' },
              fontWeight: 750,
              letterSpacing: '-0.06em',
              lineHeight: 1,
              color: spec.accent,
            }}
          >
            {spec.monogram}
          </Typography>
          {caption ? (
            <Typography variant="body2" sx={{ mt: 1.25, color: 'rgba(248,250,252,0.78)' }}>
              {caption}
            </Typography>
          ) : null}
        </Box>
      </Box>
    </Box>
  );
}
