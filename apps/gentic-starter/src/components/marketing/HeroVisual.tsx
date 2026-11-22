'use client';

import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { buildHeroVisualSpec } from '@/lib/marketing/hero-visual';

type Props = {
  seed: string;
  caption?: string;
};

/** White product visual panel — sits on the gradient hero section. */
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
        bgcolor: '#ffffff',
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
          background: spec.orbA.replace(/[\d.]+\)$/, '0.18)'),
          filter: 'blur(10px)',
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
          background: 'rgba(15, 23, 42, 0.06)',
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
              textShadow: '0 8px 28px rgba(15, 23, 42, 0.12)',
            }}
          >
            {spec.monogram}
          </Typography>
          {caption ? (
            <Typography
              variant="body2"
              sx={{ mt: 1.5, color: 'rgba(71, 85, 105, 0.92)', maxWidth: 280, mx: 'auto' }}
            >
              {caption}
            </Typography>
          ) : null}
        </Box>
      </Box>
    </Box>
  );
}
