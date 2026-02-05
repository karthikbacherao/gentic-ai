'use client';

import React from 'react';
import Link from 'next/link';
import {
  Box,
  Container,
  Typography,
  Button,
  Stack,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import { CheckCircle } from '@mui/icons-material';

type HeroContent = {
  headline: string;
  subheadline: string;
  ctaPrimary: string;
  ctaSecondary: string;
  benefits: string[];
};

const defaultContent: HeroContent = {
  headline: 'AI Voice Agents That Understand Your Business',
  subheadline:
    'Askable deploys intelligent voice AI on your website in minutes. Engage visitors 24/7, answer in their language, qualify leads, and convert conversations into customers—without scripted bots.',
  ctaPrimary: 'Request a Demo',
  ctaSecondary: 'See how it works',
  benefits: [
    'Deploy in minutes, no complex integrations',
    'Trained on your content—products, policies, FAQs',
    'Multilingual: English, Hindi, and 8+ Indian languages',
    'Works on web and phone for consistent experience',
  ],
};

export default function DemoLandingHero({ content }: { content?: Partial<HeroContent> }) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const hero = { ...defaultContent, ...content };

  return (
    <Box
      sx={{
        minHeight: { xs: 'auto', md: '90vh' },
        display: 'flex',
        alignItems: 'center',
        py: { xs: 6, md: 10 },
        background: 'linear-gradient(135deg, #0f0f23 0%, #1a1a2e 50%, #16213e 100%)',
        position: 'relative',
        overflow: 'hidden',
        '&::before': {
          content: '""',
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: `
            radial-gradient(circle at 20% 80%, rgba(79, 70, 229, 0.15) 0%, transparent 50%),
            radial-gradient(circle at 80% 20%, rgba(236, 72, 153, 0.15) 0%, transparent 50%)
          `,
          pointerEvents: 'none',
        },
      }}
    >
      <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 1 }}>
        <Stack spacing={4} alignItems="center" textAlign="center">
          <Typography
            variant={isMobile ? 'h2' : 'h1'}
            sx={{
              fontWeight: 800,
              color: 'white',
              maxWidth: 800,
              lineHeight: 1.15,
              fontSize: { xs: '2rem', sm: '2.5rem', md: '3rem' },
            }}
          >
            {hero.headline}
          </Typography>
          <Typography
            variant="h6"
            sx={{
              color: 'rgba(255,255,255,0.85)',
              maxWidth: 640,
              fontWeight: 400,
              lineHeight: 1.6,
              fontSize: { xs: '1rem', md: '1.2rem' },
            }}
          >
            {hero.subheadline}
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <Button
              component={Link}
              href="#request-demo"
              variant="contained"
              size="large"
              sx={{
                borderRadius: 3,
                px: 4,
                py: 1.5,
                fontWeight: 600,
                textTransform: 'none',
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                color: 'white',
                '&:hover': {
                  background: 'linear-gradient(135deg, #5a6fd8 0%, #6a4190 100%)',
                  transform: 'translateY(-2px)',
                },
              }}
            >
              {hero.ctaPrimary}
            </Button>
            <Button
              component={Link}
              href="#industries"
              variant="outlined"
              size="large"
              sx={{
                borderRadius: 3,
                px: 4,
                py: 1.5,
                fontWeight: 600,
                textTransform: 'none',
                borderColor: 'rgba(255,255,255,0.5)',
                color: 'white',
                '&:hover': {
                  borderColor: 'white',
                  backgroundColor: 'rgba(255,255,255,0.08)',
                },
              }}
            >
              {hero.ctaSecondary}
            </Button>
          </Stack>
          <Stack spacing={1.5} sx={{ textAlign: 'left', maxWidth: 420 }}>
            {hero.benefits.map((benefit, i) => (
              <Stack key={i} direction="row" alignItems="center" spacing={1.5}>
                <CheckCircle sx={{ color: '#667eea', fontSize: 22 }} />
                <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.9)' }}>
                  {benefit}
                </Typography>
              </Stack>
            ))}
          </Stack>
        </Stack>
      </Container>
    </Box>
  );
}
