'use client';

import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { buildHeroVisualSpec } from '@/lib/marketing/hero-visual';

type Props = {
  seed: string;
  caption?: string;
};

/** Abstract product visual derived from the app name / pitch — no external assets. */
export function HeroVisual({ seed, caption }: Props) {
  const spec = buildHeroVisualSpec(seed);

  return (
    <Box
      aria-hidden
      sx={{
        position: 'relative',
        width: '100%',
        minHeight: { xs: 240, md: 360 },
        borderRadius: { xs: 0, md: 0 },
        overflow: 'hidden',
        background: `linear-gradient(145deg, ${spec.gradientFrom} 0%, ${spec.gradientVia} 48%, ${spec.gradientTo} 100%)`,
        animation: 'marketingHeroShift 14s ease-in-out infinite alternate',
        '@keyframes marketingHeroShift': {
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
          animation: 'marketingOrbA 9s ease-in-out infinite alternate',
          '@keyframes marketingOrbA': {
            '0%': { transform: 'translate(0, 0) scale(1)' },
            '100%': { transform: 'translate(-8%, 10%) scale(1.08)' },
          },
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
          animation: 'marketingOrbB 11s ease-in-out infinite alternate',
          '@keyframes marketingOrbB': {
            '0%': { transform: 'translate(0, 0) rotate(0deg)' },
            '100%': { transform: 'translate(10%, -6%) rotate(8deg)' },
          },
        }}
      />
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          display: 'grid',
          placeItems: 'center',
          zIndex: 1,
        }}
      >
        <Box sx={{ textAlign: 'center', px: 2 }}>
          <Typography
            sx={{
              fontSize: { xs: '4.5rem', md: '6.5rem' },
              fontWeight: 750,
              letterSpacing: '-0.06em',
              lineHeight: 1,
              color: spec.accent,
              textShadow: '0 12px 40px rgba(0,0,0,0.35)',
            }}
          >
            {spec.monogram}
          </Typography>
          {caption ? (
            <Typography
              variant="body2"
              sx={{ mt: 1.5, color: 'rgba(248,250,252,0.78)', maxWidth: 280, mx: 'auto' }}
            >
              {caption}
            </Typography>
          ) : null}
        </Box>
      </Box>
    </Box>
  );
}
