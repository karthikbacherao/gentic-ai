'use client';

import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Flame, Lock, MessagesSquare, type LucideIcon } from 'lucide-react';
import { launchOsIds } from '@/cms/launchos';
import type { LandingCopy } from '@/cms/launchos-landing';
import { techFounderLandingCopy } from '@/cms/launchos-landing';
import { launchOsColors } from '@/theme';

const PROBLEM_ICONS: Record<LandingCopy['problems']['cards'][number]['icon'], LucideIcon> = {
  flame: Flame,
  messages: MessagesSquare,
  lock: Lock,
};

type ProblemSolutionSectionProps = {
  copy?: LandingCopy;
};

export function ProblemSolutionSection({
  copy = techFounderLandingCopy,
}: ProblemSolutionSectionProps) {
  const problems = copy.problems;
  return (
    <Box
      id={launchOsIds.problems.section}
      component="section"
      sx={{
        py: { xs: 8, md: 12 },
        background:
          'radial-gradient(ellipse 70% 50% at 20% 0%, rgba(139, 92, 246, 0.12), transparent 55%)',
      }}
    >
      <Container maxWidth="lg">
        <Stack spacing={1.5} sx={{ mb: { xs: 4, md: 5 }, maxWidth: 720 }}>
          <Typography
            variant="overline"
            sx={{ color: '#a5b4fc', letterSpacing: '0.14em', fontWeight: 700 }}
          >
            {problems.eyebrow}
          </Typography>
          <Typography variant="h2" sx={{ fontSize: { xs: '1.8rem', md: '2.4rem' } }}>
            {problems.title}
          </Typography>
          <Typography color="text.secondary" sx={{ fontSize: '1.05rem', lineHeight: 1.6 }}>
            {problems.subtitle}
          </Typography>
        </Stack>

        <Grid container spacing={2.5}>
          {problems.cards.map((card, index) => {
            const Icon = PROBLEM_ICONS[card.icon];
            return (
              <Grid key={card.id} size={{ xs: 12, md: 4 }}>
                <Box
                  sx={{
                    height: '100%',
                    p: { xs: 2.5, md: 3 },
                    borderRadius: 3,
                    border: '1px solid',
                    borderColor: 'divider',
                    bgcolor: 'rgba(15, 23, 42, 0.65)',
                    transition: 'transform 200ms ease, border-color 200ms ease, box-shadow 200ms ease',
                    animation: `fadeRise 600ms ease ${index * 90}ms both`,
                    '@keyframes fadeRise': {
                      from: { opacity: 0, transform: 'translateY(10px)' },
                      to: { opacity: 1, transform: 'translateY(0)' },
                    },
                    '&:hover': {
                      transform: 'translateY(-4px)',
                      borderColor: 'rgba(129, 140, 248, 0.45)',
                      boxShadow: `0 16px 40px rgba(2, 6, 23, 0.45), 0 0 24px ${launchOsColors.glow}`,
                    },
                  }}
                >
                  <Box
                    aria-hidden
                    sx={{
                      width: 44,
                      height: 44,
                      mb: 2,
                      borderRadius: 1.5,
                      display: 'grid',
                      placeItems: 'center',
                      background: launchOsColors.gradient,
                      boxShadow: `0 0 20px ${launchOsColors.glow}`,
                      color: '#041016',
                    }}
                  >
                    <Icon size={22} strokeWidth={2.25} />
                  </Box>
                  <Typography variant="h3" sx={{ fontSize: '1.15rem', mb: 1.25 }}>
                    {card.title}
                  </Typography>
                  <Typography color="text.secondary" sx={{ lineHeight: 1.6 }}>
                    {card.description}
                  </Typography>
                </Box>
              </Grid>
            );
          })}
        </Grid>
      </Container>
    </Box>
  );
}
