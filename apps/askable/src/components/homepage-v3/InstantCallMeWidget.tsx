'use client';

import React from 'react';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import PhoneInTalkIcon from '@mui/icons-material/PhoneInTalk';
import type { HomepageV3SpacingVariant, HomepageV3Sx } from './types';
import { stackGap } from './spacing';

export type InstantCallMeWidgetProps = {
  variant?: HomepageV3SpacingVariant;
  title?: string;
  description?: string;
  /** Called with E.164-ish digits only after consent checked */
  onSubmit: (phoneDigits: string) => Promise<void> | void;
  sx?: HomepageV3Sx;
};

function normalizePhone(input: string) {
  return input.replace(/\D/g, '');
}

export default function InstantCallMeWidget({
  variant = 'standard',
  title = 'Hear the agent on your phone',
  description = 'Enter your number and we will call you instantly with a short demo.',
  onSubmit,
  sx,
}: InstantCallMeWidgetProps) {
  const gap = stackGap(variant);
  const [phone, setPhone] = React.useState('');
  const [consent, setConsent] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [done, setDone] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const digits = normalizePhone(phone);
    if (digits.length < 10) {
      setError('Enter a valid phone number.');
      return;
    }
    if (!consent) {
      setError('Please confirm consent to receive a call.');
      return;
    }
    setLoading(true);
    try {
      await onSubmit(digits);
      setDone(true);
      setPhone('');
      setConsent(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      component="form"
      onSubmit={handleSubmit}
      sx={[
        {
          width: '100%',
        },
        ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
      ]}
    >
      <Stack spacing={gap}>
        <Box>
          <Typography variant="subtitle1" fontWeight={800}>
            {title}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {description}
          </Typography>
        </Box>
        <TextField
          label="Mobile number"
          type="tel"
          autoComplete="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          fullWidth
          size={variant === 'dense' ? 'small' : 'medium'}
          placeholder="+1 …"
        />
        <FormControlLabel
          control={<Checkbox checked={consent} onChange={(_, v) => setConsent(v)} size={variant === 'dense' ? 'small' : 'medium'} />}
          label={<Typography variant="body2">I agree to receive an automated demo call to this number.</Typography>}
        />
        {error && <Alert severity="error">{error}</Alert>}
        {done && <Alert severity="success">Request received — your phone should ring shortly.</Alert>}
        <Button
          type="submit"
          variant="contained"
          color="primary"
          disabled={loading}
          startIcon={<PhoneInTalkIcon />}
          sx={{ textTransform: 'none', fontWeight: 700 }}
        >
          {loading ? 'Calling…' : 'Call me now'}
        </Button>
      </Stack>
    </Box>
  );
}
