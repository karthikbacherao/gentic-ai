'use client';

import React from 'react';
import {
  AppBar,
  Box,
  Button,
  Chip,
  Container,
  Stack,
  Toolbar,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';

const MENU_ITEMS = ['Product', 'Solutions', 'Pricing', 'Integrations', 'Resources', 'Docs', 'Company'];

type HeroSectionProps = {
  option?: 'a' | 'b';
};

export const HeroSection: React.FC<HeroSectionProps> = ({ option = 'a' }) => {
  const theme = useTheme();
  const isTablet = useMediaQuery(theme.breakpoints.down('lg'));
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const isOptionB = option === 'b';

  return (
    <Box
      sx={{
        minHeight: '100vh',
        background: 'linear-gradient(180deg, #f8fbff 0%, #eef4ff 100%)',
        color: '#0f172a',
      }}
    >
      <AppBar
        elevation={0}
        position="static"
        sx={{
          bgcolor: 'transparent',
          borderBottom: '1px solid',
          borderColor: 'rgba(15, 23, 42, 0.08)',
        }}
      >
        <Container maxWidth="xl">
          <Toolbar disableGutters sx={{ minHeight: 72, gap: 2 }}>
            <Typography sx={{ fontSize: 22, fontWeight: 800, letterSpacing: 0.3 }}>Askable</Typography>

            {!isTablet && (
              <Stack direction="row" spacing={0.5} sx={{ ml: 3 }}>
                {MENU_ITEMS.map((item) => (
                  <Button key={item} color="inherit" sx={{ textTransform: 'none', color: '#334155', px: 1.2 }}>
                    {item}
                  </Button>
                ))}
              </Stack>
            )}

            <Stack direction="row" spacing={1} sx={{ ml: 'auto' }}>
              <Button sx={{ textTransform: 'none', color: '#334155' }}>Sign in</Button>
              {!isMobile && (
                <Button variant="outlined" sx={{ textTransform: 'none', borderRadius: 2 }}>
                  Demo
                </Button>
              )}
              <Button variant="contained" sx={{ textTransform: 'none', borderRadius: 2 }}>
                Start free trial
              </Button>
            </Stack>
          </Toolbar>
        </Container>
      </AppBar>

      <Container maxWidth="xl" sx={{ py: { xs: 6, md: 8 } }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={{ xs: 4, md: 6 }} alignItems="center">
          <Box sx={{ flex: 1 }}>
            <Stack spacing={2.5}>
              <Chip
                label="Website + Phone AI Agents"
                sx={{ width: 'fit-content', fontWeight: 600, bgcolor: 'white', border: '1px solid #dbeafe' }}
              />
              <Typography
                variant={isMobile ? 'h3' : 'h2'}
                sx={{ fontWeight: 800, lineHeight: 1.1, maxWidth: 760 }}
              >
                {isOptionB
                  ? 'GROW REVENUE AND CUT RESPONSE COSTS WITH VOICE-LED AI AGENTS'
                  : 'LAUNCH Voice-Led AI AGENTS FOR YOUR WEBSITE AND PHONE LINES IN MINUTES'}
              </Typography>
              <Typography sx={{ color: '#334155', fontSize: { xs: 16, md: 19 }, maxWidth: 760 }}>
                {isOptionB
                  ? 'Askable helps SME teams handle inquiries in human-like voice and chat, qualify leads, and route high-intent buyers to humans with full context in seconds.'
                  : 'Askable helps teams deploy website and telephony agents that answer instantly, qualify leads, book appointments, and hand off to humans with full context.'}
              </Typography>
              {isOptionB && (
                <Typography sx={{ color: '#0f172a', fontWeight: 700 }}>
                  Outcome proof: Up to 60% fewer repetitive support tickets | Up to 25% higher lead conversion
                </Typography>
              )}
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ pt: 1 }}>
                <Button variant="contained" size="large" sx={{ textTransform: 'none' }}>
                  Try Agent Demo
                </Button>
                <Button variant="outlined" size="large" sx={{ textTransform: 'none' }}>
                  Book Founder Demo
                </Button>
                <Button variant="outlined" size="large" sx={{ textTransform: 'none' }}>
                  Get instant callback
                </Button>
              </Stack>
            </Stack>
          </Box>

          <Box
            sx={{
              flex: 1,
              width: '100%',
              maxWidth: 560,
              borderRadius: 4,
              bgcolor: 'white',
              border: '1px solid #e2e8f0',
              boxShadow: '0 18px 38px rgba(15, 23, 42, 0.08)',
              p: { xs: 2.5, md: 3 },
            }}
          >
            <Stack spacing={2}>
              <Typography sx={{ fontWeight: 700, color: '#0f172a' }}>Live Demo Preview</Typography>
              <Typography sx={{ color: '#475569' }}>
                Simulate a website inquiry, phone call, qualification flow, and instant handoff in one guided path.
              </Typography>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                <Chip label="Human-like latency" />
                <Chip label="Voice + Chat handoff" />
                <Chip label="CRM-ready capture" />
              </Stack>
            </Stack>
          </Box>
        </Stack>
      </Container>
    </Box>
  );
};

export default HeroSection;
