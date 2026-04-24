'use client';

import React from 'react';
import {
  Alert,
  Box,
  Button,
  Container,
  Stack,
  TextField,
  ThemeProvider,
  Typography,
  createTheme,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import AuraVisualizer from './AuraVisualizer';
import GlassCard from './GlassCard';
import LatencyBadge from './LatencyBadge';

type EngagementContent = typeof import('@/cms/askable-homepage-v3').askableHomepageV3Engagement;

const engagementTheme = createTheme({
  palette: {
    mode: 'dark',
    primary: { main: '#22d3ee' },
    secondary: { main: '#818cf8' },
    background: { default: '#030712', paper: '#0b1224' },
    text: { primary: '#f1f5f9', secondary: alpha('#e2e8f0', 0.72) },
    divider: alpha('#22d3ee', 0.12),
  },
  shape: { borderRadius: 12 },
});

function normalizePhone(input: string) {
  return input.replace(/\D/g, '');
}

function EngagementInner({ content }: { content: EngagementContent }) {
  const theme = useTheme();
  const compact = useMediaQuery(theme.breakpoints.down('sm'));
  const auraSize = compact ? 200 : 260;

  const [phone, setPhone] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [speaking, setSpeaking] = React.useState(false);
  const [auraLevel, setAuraLevel] = React.useState(0.38);

  React.useEffect(() => {
    if (speaking) {
      const id = window.setInterval(() => {
        setAuraLevel(0.78 + Math.random() * 0.2);
      }, 100);
      const stop = window.setTimeout(() => {
        setSpeaking(false);
      }, 10000);
      return () => {
        window.clearInterval(id);
        window.clearTimeout(stop);
      };
    }
    const id = window.setInterval(() => {
      setAuraLevel(0.32 + Math.sin(Date.now() / 900) * 0.12);
    }, 80);
    return () => window.clearInterval(id);
  }, [speaking]);

  const handleCall = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const digits = normalizePhone(phone);
    if (digits.length < 10) {
      setError('Enter a valid phone number (include country code if applicable).');
      return;
    }
    setSpeaking(true);
  };

  return (
    <Box
      component="section"
      sx={{
        py: { xs: 5, md: 7 },
        background:
          'radial-gradient(ellipse 120% 80% at 50% 0%, rgba(34,211,238,0.12), transparent 55%), #030712',
        color: 'text.primary',
      }}
    >
      <Container maxWidth="md">
        <GlassCard
          variant="standard"
          display="emphasis"
          sx={{
            position: 'relative',
            background: `${alpha('#0f172a', 0.75)} padding-box, linear-gradient(135deg, ${alpha(
              '#22d3ee',
              0.55,
            )}, ${alpha('#6366f1', 0.45)}) border-box`,
            border: '1px solid transparent',
            boxShadow: `0 0 0 1px ${alpha('#22d3ee', 0.08)}, 0 24px 80px ${alpha('#000', 0.55)}`,
          }}
        >
          <Box sx={{ position: 'absolute', top: 16, right: 16, zIndex: 2 }}>
            <LatencyBadge
              latencyMs={content.latencyMs}
              variant="standard"
              mode="demo"
              labelStyle="technical"
              sx={{
                borderColor: alpha('#22d3ee', 0.45),
                bgcolor: alpha('#22d3ee', 0.1),
              }}
            />
          </Box>

          <Stack spacing={3} sx={{ pt: { xs: 4, sm: 1 } }}>
            <Box>
              <Typography
                variant="h2"
                sx={{ fontWeight: 800, letterSpacing: '-0.02em', fontSize: { xs: '1.65rem', sm: '2rem' } }}
              >
                {content.title}
              </Typography>
              <Typography variant="body1" sx={{ mt: 1.25, color: 'text.secondary', lineHeight: 1.6 }}>
                {content.subtitle}
              </Typography>
            </Box>

            <Box
              component="form"
              onSubmit={handleCall}
              sx={{
                display: 'flex',
                flexDirection: { xs: 'column', md: 'row' },
                alignItems: { md: 'stretch' },
                gap: { xs: 3, md: 4 },
              }}
            >
              <Stack spacing={2} sx={{ flex: 1, minWidth: 0 }}>
                <TextField
                  label={content.phoneLabel}
                  placeholder={content.phonePlaceholder}
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  fullWidth
                  variant="outlined"
                  error={Boolean(error)}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      borderRadius: 2,
                      bgcolor: alpha('#020617', 0.55),
                      '& fieldset': { borderColor: alpha('#22d3ee', 0.25) },
                      '&:hover fieldset': { borderColor: alpha('#22d3ee', 0.45) },
                      '&.Mui-focused fieldset': { borderColor: '#22d3ee' },
                    },
                    '& .MuiInputLabel-root': { color: 'text.secondary' },
                  }}
                />
                {error && <Alert severity="error">{error}</Alert>}
                <Button
                  type="submit"
                  variant="contained"
                  size="large"
                  sx={{
                    textTransform: 'none',
                    fontWeight: 800,
                    py: 1.25,
                    borderRadius: 2,
                    boxShadow: `0 0 24px ${alpha('#22d3ee', 0.35)}`,
                  }}
                >
                  {content.callButtonLabel}
                </Button>
                {speaking && (
                  <Typography variant="caption" sx={{ color: alpha('#22d3ee', 0.85), fontWeight: 600 }}>
                    Agent speaking — aura amplitude elevated (demo).
                  </Typography>
                )}
              </Stack>

              <Box
                sx={{
                  flexShrink: 0,
                  alignSelf: 'center',
                  position: 'relative',
                  width: auraSize,
                  height: auraSize,
                  filter: speaking
                    ? `drop-shadow(0 0 28px ${alpha('#22d3ee', 0.55)})`
                    : `drop-shadow(0 0 14px ${alpha('#22d3ee', 0.25)})`,
                  transition: 'filter 0.45s ease',
                }}
              >
                <AuraVisualizer level={auraLevel} size={auraSize} />
              </Box>
            </Box>
          </Stack>
        </GlassCard>
      </Container>
    </Box>
  );
}

export type HomepageV3ImmediateEngagementProps = {
  content: EngagementContent;
};

export default function HomepageV3ImmediateEngagement({ content }: HomepageV3ImmediateEngagementProps) {
  return (
    <ThemeProvider theme={engagementTheme}>
      <EngagementInner content={content} />
    </ThemeProvider>
  );
}
