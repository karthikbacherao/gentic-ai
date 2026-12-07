'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';
import { launchOsIds, launchOsWaitlistFlow } from '@/cms/launchos';
import type { LandingCopy, LandingIcp } from '@/cms/launchos-landing';
import { trackEvent } from '@/lib/analytics/client';
import { launchOsColors } from '@/theme';

type ConfirmationViewProps = {
  email: string;
  copy?: LandingCopy['waitlist'];
  icp?: LandingIcp;
};

export function ConfirmationView({
  email,
  copy = launchOsWaitlistFlow,
  icp = 'tech_founder',
}: ConfirmationViewProps) {
  const showLogin =
    icp === 'tech_founder' && Boolean(copy.confirmationLoginLabel && copy.confirmationLoginHref);

  const loginHref = React.useMemo(() => {
    if (!copy.confirmationLoginHref) return '/login';
    const params = new URLSearchParams({
      mode: 'signup',
      email,
    });
    const base = copy.confirmationLoginHref;
    return `${base}${base.includes('?') ? '&' : '?'}${params.toString()}`;
  }, [copy.confirmationLoginHref, email]);

  return (
    <Box
      id={launchOsIds.flow.confirmation}
      role="status"
      aria-live="polite"
      sx={{
        width: '100%',
        textAlign: 'center',
        py: { xs: 1, md: 2 },
        animation: 'confirmIn 420ms ease both',
        '@keyframes confirmIn': {
          from: { opacity: 0, transform: 'translateY(10px) scale(0.98)' },
          to: { opacity: 1, transform: 'translateY(0) scale(1)' },
        },
      }}
    >
      <Stack spacing={2} alignItems="center">
        <Box
          sx={{
            width: 64,
            height: 64,
            borderRadius: '50%',
            display: 'grid',
            placeItems: 'center',
            background: launchOsColors.gradient,
            boxShadow: `0 0 36px ${launchOsColors.glow}`,
            color: '#041016',
          }}
          aria-hidden
        >
          <CheckCircle2 size={34} strokeWidth={2.25} />
        </Box>

        <Box
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 0.75,
            px: 1.5,
            py: 0.5,
            borderRadius: 999,
            border: '1px solid rgba(165, 180, 252, 0.35)',
            bgcolor: 'rgba(99, 102, 241, 0.14)',
            color: '#c7d2fe',
            fontSize: '0.78rem',
            fontWeight: 650,
          }}
        >
          <Sparkles size={14} aria-hidden />
          {copy.confirmationBadge}
        </Box>

        <Typography
          id={launchOsIds.flow.title}
          component="h2"
          variant="h3"
          sx={{ fontSize: { xs: '1.45rem', md: '1.7rem' }, maxWidth: 440 }}
        >
          {copy.confirmationTitle}
        </Typography>

        <Typography
          id={launchOsIds.flow.description}
          color="text.secondary"
          sx={{ maxWidth: 460, lineHeight: 1.65, fontSize: '1.02rem' }}
        >
          {copy.confirmationBody}
        </Typography>

        <Typography variant="caption" color="text.secondary" sx={{ opacity: 0.8 }}>
          Sent to {email}
        </Typography>

        {showLogin ? (
          <Button
            id={launchOsIds.flow.confirmationLogin}
            href={loginHref}
            variant="contained"
            endIcon={<ArrowRight size={18} aria-hidden />}
            onClick={() => {
              trackEvent('cta_click', 'waitlist_confirmation_login', {
                utm_icp: icp,
              });
            }}
            sx={{
              mt: 0.5,
              px: 2.5,
              py: 1.25,
              background: launchOsColors.gradient,
              boxShadow: `0 0 24px ${launchOsColors.glow}`,
              '&:hover': {
                background: launchOsColors.gradient,
                filter: 'brightness(1.08)',
                boxShadow: `0 0 32px ${launchOsColors.glow}`,
              },
            }}
          >
            {copy.confirmationLoginLabel}
          </Button>
        ) : null}
      </Stack>
    </Box>
  );
}
