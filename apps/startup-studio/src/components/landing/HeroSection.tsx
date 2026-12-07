'use client';

import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Sparkles } from 'lucide-react';
import { launchOsIds } from '@/cms/launchos';
import type { LandingCopy } from '@/cms/launchos-landing';
import { techFounderLandingCopy } from '@/cms/launchos-landing';
import type { UseWaitlistFlowResult } from '@/lib/waitlist/useWaitlistFlow';
import { launchOsColors } from '@/theme';
import { WaitlistFlow } from './WaitlistFlow';

type HeroSectionProps = {
  flow: UseWaitlistFlowResult;
  copy?: LandingCopy;
};

export function HeroSection({ flow, copy = techFounderLandingCopy }: HeroSectionProps) {
  return (
    <Box
      id={launchOsIds.hero.section}
      component="section"
      sx={{
        position: 'relative',
        pt: { xs: 8, md: 12 },
        pb: { xs: 8, md: 10 },
        overflow: 'hidden',
        background: launchOsColors.softGradient,
      }}
    >
      <Container maxWidth="md">
        <Stack alignItems="center" textAlign="center" spacing={{ xs: 2.5, md: 3 }}>
          <Box
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.75,
              px: 1.75,
              py: 0.75,
              borderRadius: 999,
              border: '1px solid rgba(165, 180, 252, 0.35)',
              bgcolor: 'rgba(99, 102, 241, 0.12)',
              color: '#c7d2fe',
              fontSize: '0.8rem',
              fontWeight: 600,
              letterSpacing: '0.02em',
              animation: 'fadeRise 700ms ease both',
              '@keyframes fadeRise': {
                from: { opacity: 0, transform: 'translateY(8px)' },
                to: { opacity: 1, transform: 'translateY(0)' },
              },
            }}
          >
            <Sparkles size={14} aria-hidden />
            {copy.hero.announcementPill}
          </Box>

          <Typography
            component="h1"
            variant="h1"
            sx={{
              fontSize: { xs: '2.15rem', sm: '2.9rem', md: '3.55rem' },
              maxWidth: 860,
              animation: 'fadeRise 800ms ease 80ms both',
            }}
          >
            {copy.hero.headline}
          </Typography>

          <Typography
            color="text.secondary"
            sx={{
              fontSize: { xs: '1.02rem', md: '1.18rem' },
              lineHeight: 1.65,
              maxWidth: 720,
              animation: 'fadeRise 850ms ease 140ms both',
            }}
          >
            {copy.hero.subtitle}
          </Typography>

          <Box
            sx={{
              width: '100%',
              display: 'flex',
              justifyContent: 'center',
              pt: 1,
              animation: 'fadeRise 900ms ease 200ms both',
            }}
          >
            <WaitlistFlow flow={flow} copy={copy} />
          </Box>

          {flow.flowStep === 'capture' ? (
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{
                opacity: 0.85,
                animation: 'fadeRise 950ms ease 260ms both',
                maxWidth: 640,
              }}
            >
              {copy.hero.trustCopy}
            </Typography>
          ) : null}
        </Stack>
      </Container>
    </Box>
  );
}
