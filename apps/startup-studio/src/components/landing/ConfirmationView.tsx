'use client';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { CheckCircle2, Sparkles } from 'lucide-react';
import { launchOsIds, launchOsWaitlistFlow } from '@/cms/launchos';
import { launchOsColors } from '@/theme';

type ConfirmationViewProps = {
  email: string;
};

export function ConfirmationView({ email }: ConfirmationViewProps) {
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
          {launchOsWaitlistFlow.confirmationBadge}
        </Box>

        <Typography
          id={launchOsIds.flow.title}
          component="h2"
          variant="h3"
          sx={{ fontSize: { xs: '1.45rem', md: '1.7rem' }, maxWidth: 440 }}
        >
          {launchOsWaitlistFlow.confirmationTitle}
        </Typography>

        <Typography
          id={launchOsIds.flow.description}
          color="text.secondary"
          sx={{ maxWidth: 460, lineHeight: 1.65, fontSize: '1.02rem' }}
        >
          {launchOsWaitlistFlow.confirmationBody}
        </Typography>

        <Typography variant="caption" color="text.secondary" sx={{ opacity: 0.8 }}>
          Sent to {email}
        </Typography>
      </Stack>
    </Box>
  );
}
