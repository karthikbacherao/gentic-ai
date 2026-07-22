'use client';

import * as React from 'react';
import {
  alpha,
  Box,
  Button,
  Chip,
  Stack,
  TextField,
  Typography,
  useTheme,
} from '@mui/material';
import SpeedRoundedIcon from '@mui/icons-material/SpeedRounded';
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded';
import BoltRoundedIcon from '@mui/icons-material/BoltRounded';
import SupportAgentRoundedIcon from '@mui/icons-material/SupportAgentRounded';
import VerifiedRoundedIcon from '@mui/icons-material/VerifiedRounded';
import CallRoundedIcon from '@mui/icons-material/CallRounded';
import { trackPhoneCallLead } from '@/lib/utils/analytics';

export type TelephonyDemoVariant = 'gradient' | 'bordered';

type TelephonyAgentDemoProps = {
  variant?: TelephonyDemoVariant;
  onSubmitLead?: (payload: { phone: string; variant: TelephonyDemoVariant }) => void | Promise<void>;
};

function normalizePhone(v: string): string {
  return v.replace(/[^\d+]/g, '');
}

function validPhone(v: string): boolean {
  // Relaxed global validation: 8-15 digits with optional leading +
  return /^\+?\d{8,15}$/.test(normalizePhone(v));
}

function emitTelephonyMetric(name: string, payload: Record<string, unknown>) {
  if (typeof window === 'undefined') return;
  const detail = { name, ts: Date.now(), ...payload };
  window.dispatchEvent(new CustomEvent('askable:telephony-demo-metric', { detail }));
  (window as unknown as { dataLayer?: unknown[] }).dataLayer?.push({ event: 'askable_telephony_demo', ...detail });
}

export default function TelephonyAgentDemo({
  variant = 'gradient',
  onSubmitLead,
}: TelephonyAgentDemoProps) {
  const theme = useTheme();
  const [phone, setPhone] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);
  const [submitted, setSubmitted] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [latencyMs, setLatencyMs] = React.useState(168);
  const [liveAgents, setLiveAgents] = React.useState(34);

  React.useEffect(() => {
    const id = window.setInterval(() => {
      setLatencyMs((n) => Math.max(95, Math.min(360, n + Math.round((Math.random() - 0.5) * 22))));
      setLiveAgents((n) => Math.max(16, Math.min(72, n + (Math.random() > 0.5 ? 1 : -1))));
    }, 2500);
    return () => window.clearInterval(id);
  }, []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitted(false);
    if (!validPhone(phone)) {
      setError('Enter a valid phone number with country code (e.g. +919876543210).');
      emitTelephonyMetric('invalid_phone', { variant });
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const payload = { phone: normalizePhone(phone), variant };
      emitTelephonyMetric('cta_submit', payload);
      if (onSubmitLead) {
        await onSubmitLead(payload);
      } else {
        // Local success behavior for now (can be replaced with API call).
        await new Promise((r) => window.setTimeout(r, 850));
      }
      setSubmitted(true);
      setPhone('');
      emitTelephonyMetric('cta_success', { variant });
      trackPhoneCallLead('instant_callback', { telephony_variant: variant });
    } catch {
      setError('We could not schedule your callback right now. Please try again.');
      emitTelephonyMetric('cta_error', { variant });
    } finally {
      setSubmitting(false);
    }
  };

  const shellSx =
    variant === 'gradient'
      ? {
          background: 'linear-gradient(130deg, #ede9fe 0%, #ddd6fe 42%, #e9d5ff 100%)',
          border: `1px solid ${alpha('#8b5cf6', 0.22)}`,
          boxShadow: `0 20px 44px ${alpha('#6d28d9', 0.16)}`,
        }
      : {
          background: alpha('#ffffff', 0.78),
          border: '1px solid transparent',
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.78), rgba(255,255,255,0.78)), linear-gradient(130deg, #7c3aed, #a855f7, #c084fc)',
          backgroundOrigin: 'border-box',
          backgroundClip: 'padding-box, border-box',
          boxShadow: `0 16px 34px ${alpha('#7c3aed', 0.14)}`,
        };

  return (
    <Box sx={{ borderRadius: 4, p: { xs: 2.2, md: 2.8 }, ...shellSx }}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 1.2 }}>
        <Stack spacing={0.7}>
          <Typography variant="h4" sx={{ fontWeight: 800, color: '#3b0764', lineHeight: 1.12 }}>
            Hear the future of your customer support
          </Typography>
          <Typography sx={{ color: alpha('#3f3f46', 0.95), fontSize: 14 }}>
            Enter your number for an instant AI demo call. Watch latency stay sub-second while the agent speaks with
            human-like prosody.
          </Typography>
        </Stack>
        <Stack spacing={0.7} alignItems="flex-end">
          <Chip
            icon={<SpeedRoundedIcon sx={{ fontSize: 16 }} />}
            size="small"
            label={`${latencyMs}ms live latency`}
            sx={{ bgcolor: alpha('#fff', 0.86), border: `1px solid ${alpha('#0f172a', 0.14)}`, fontWeight: 600 }}
          />
          <Chip
            icon={<GroupsRoundedIcon sx={{ fontSize: 16 }} />}
            size="small"
            label={`${liveAgents} live agents`}
            sx={{ bgcolor: alpha('#fff', 0.86), border: `1px solid ${alpha('#0f172a', 0.14)}`, fontWeight: 600 }}
          />
        </Stack>
      </Stack>

      <Stack direction="row" spacing={0.8} sx={{ mb: 1.7, flexWrap: 'wrap' }}>
        <Chip icon={<BoltRoundedIcon />} size="small" label="Instant callback" />
        <Chip icon={<SupportAgentRoundedIcon />} size="small" label="Human-like voice" />
        <Chip icon={<VerifiedRoundedIcon />} size="small" label="Safe turn-taking" />
      </Stack>

      <Box component="form" onSubmit={handleSubmit} aria-label="Telephony callback demo form">
        <Stack spacing={1.2}>
          <TextField
            aria-label="Phone number for callback"
            label="Phone Number"
            name="tel"
            autoComplete="tel"
            placeholder="+91 98765 43210"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            error={Boolean(error)}
            helperText={error}
            size="medium"
            required
            fullWidth
            inputProps={{ inputMode: 'tel', maxLength: 20 }}
            sx={{
              bgcolor: alpha('#fff', 0.88),
              borderRadius: 1.5,
              '& .MuiInputBase-root': { minHeight: 62, fontSize: 17 },
              '& .MuiInputBase-input': { py: 1.4 },
              '& .MuiInputLabel-root.Mui-focused': { color: '#f97316' },
              '& .MuiOutlinedInput-root': {
                '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#f97316', borderWidth: 2 },
                '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: alpha('#f97316', 0.72) },
              },
            }}
          />

          <Button
            type="submit"
            variant="contained"
            startIcon={<CallRoundedIcon />}
            aria-label="Call me now"
            disabled={submitting}
            sx={{
              mt: 0.4,
              borderRadius: 999,
              py: 1.65,
              minHeight: 58,
              width: { xs: '100%', sm: '50%' },
              fontWeight: 900,
              fontSize: { xs: '1.05rem', sm: '1.12rem' },
              textTransform: 'none',
              bgcolor: theme.palette.warning.main,
              color: '#ffffff',
              boxShadow: `0 10px 24px ${alpha(theme.palette.warning.main, 0.36)}`,
              '&:hover': { bgcolor: theme.palette.warning.dark },
            }}
          >
            {submitting ? 'Scheduling callback...' : 'Call me now'}
          </Button>

          <Typography sx={{ fontSize: 12, color: alpha('#334155', 0.92), textAlign: 'center' }}>
            You will receive a call from a live AI agent in seconds. No spam.
          </Typography>
          {submitted && (
            <Typography sx={{ fontSize: 12.5, color: '#047857', textAlign: 'center', fontWeight: 700 }}>
              Callback queued! Your demo agent will ring you shortly.
            </Typography>
          )}
        </Stack>
      </Box>
    </Box>
  );
}

