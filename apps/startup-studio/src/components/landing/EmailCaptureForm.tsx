'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import InputLabel from '@mui/material/InputLabel';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { visuallyHidden } from '@mui/utils';
import { ArrowRight } from 'lucide-react';
import { launchOsHero, launchOsIds } from '@/cms/launchos';
import type { LandingCopy } from '@/cms/launchos-landing';
import { launchOsColors } from '@/theme';

type EmailCaptureFormProps = {
  /** Called after local validation. Return true on success. */
  onEmailSubmit: (email: string) => Promise<boolean>;
  loading?: boolean;
  error?: string | null;
  autoFocus?: boolean;
  compact?: boolean;
  heroCopy?: LandingCopy['hero'];
};

export function EmailCaptureForm({
  onEmailSubmit,
  loading = false,
  error = null,
  autoFocus = false,
  compact = false,
  heroCopy = launchOsHero,
}: EmailCaptureFormProps) {
  const [email, setEmail] = React.useState('');
  const [localError, setLocalError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const displayError = localError || error;
  const busy = loading || submitting;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLocalError(null);

    const trimmed = email.trim();
    if (!trimmed.includes('@')) {
      setLocalError(heroCopy.emailInvalidError);
      return;
    }

    setSubmitting(true);
    try {
      const ok = await onEmailSubmit(trimmed);
      if (ok) {
        setEmail('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box
      component="form"
      id={launchOsIds.hero.emailForm}
      name="launchos-email-capture"
      noValidate
      onSubmit={handleSubmit}
      aria-describedby={displayError ? launchOsIds.hero.emailError : undefined}
      sx={{ width: '100%', maxWidth: compact ? 420 : 560 }}
    >
      <InputLabel
        id={launchOsIds.hero.emailLabel}
        htmlFor={launchOsIds.hero.emailInput}
        sx={visuallyHidden}
      >
        {heroCopy.emailLabel}
      </InputLabel>

      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1.25}
        sx={{
          p: 0.75,
          borderRadius: 999,
          border: '1px solid',
          borderColor: displayError ? 'error.main' : 'divider',
          bgcolor: 'rgba(15, 23, 42, 0.85)',
          boxShadow: `0 0 0 1px rgba(99, 102, 241, 0.12), 0 20px 50px rgba(2, 6, 23, 0.45)`,
        }}
      >
        <TextField
          id={launchOsIds.hero.emailInput}
          name="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={heroCopy.emailPlaceholder}
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          autoFocus={autoFocus}
          fullWidth
          disabled={busy}
          variant="standard"
          error={Boolean(displayError)}
          inputProps={{
            'aria-labelledby': launchOsIds.hero.emailLabel,
            'aria-invalid': Boolean(displayError),
            'aria-describedby': displayError ? launchOsIds.hero.emailError : undefined,
            'aria-required': true,
          }}
          InputProps={{
            disableUnderline: true,
            sx: {
              px: 2,
              py: { xs: 1, sm: 0.5 },
              color: 'text.primary',
              fontSize: '1rem',
            },
          }}
        />
        <Button
          id={launchOsIds.hero.submit}
          name="submit"
          type="submit"
          variant="contained"
          disabled={busy}
          aria-busy={busy}
          endIcon={busy ? undefined : <ArrowRight size={18} aria-hidden />}
          sx={{
            flexShrink: 0,
            px: 2.5,
            py: 1.25,
            whiteSpace: 'nowrap',
            background: launchOsColors.gradient,
            boxShadow: `0 0 28px ${launchOsColors.glow}`,
            transition: 'transform 180ms ease, filter 180ms ease, box-shadow 180ms ease',
            '&:hover': {
              background: launchOsColors.gradient,
              filter: 'brightness(1.08)',
              transform: 'translateY(-1px)',
              boxShadow: `0 0 36px ${launchOsColors.glow}`,
            },
          }}
        >
          {busy ? (
            <CircularProgress size={18} color="inherit" aria-label="Submitting" />
          ) : (
            heroCopy.ctaLabel
          )}
        </Button>
      </Stack>

      {displayError ? (
        <Typography
          id={launchOsIds.hero.emailError}
          role="alert"
          color="error"
          variant="body2"
          sx={{ mt: 1.25, px: 1 }}
        >
          {displayError}
        </Typography>
      ) : null}
    </Box>
  );
}
