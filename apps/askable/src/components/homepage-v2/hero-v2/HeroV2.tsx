'use client';

import React from 'react';
import { Box, Button, Chip, Container, Stack, Typography, useTheme } from '@mui/material';
import TranslateRoundedIcon from '@mui/icons-material/TranslateRounded';
import FactCheckRoundedIcon from '@mui/icons-material/FactCheckRounded';
import HubRoundedIcon from '@mui/icons-material/HubRounded';
import AnnouncementBar, { announcementDiscountPreset, announcementLaunchPreset } from '../AnnouncementBar';
import AskableDemo from '../AskableDemo';
import MegaMenuNavbar from '../MegaMenuNavbar';
import { askableHomepageV2Links } from '@/cms/askable-homepage-v2';
import BookDemoCtaButton from '@/components/book-demo/BookDemoCtaButton';

/** Set to 'launch', 'discount', or null to hide the announcement bar. */
const HERO_ANNOUNCEMENT: 'launch' | 'discount' | null = null;

export default function HeroV2() {
  const theme = useTheme();
  const heroCtas = askableHomepageV2Links.ctas.hero;
  return (
    <Box
      sx={{
        minHeight: { xs: 'auto', md: '100vh' },
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        color: 'white',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        '&::before': {
          content: '""',
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background:
            'radial-gradient(circle at 20% 80%, rgba(120, 119, 198, 0.3) 0%, transparent 50%), radial-gradient(circle at 80% 20%, rgba(255, 119, 198, 0.3) 0%, transparent 50%)',
          pointerEvents: 'none',
        },
      }}
    >
      <Box sx={{ position: 'sticky', top: 0, zIndex: 50, alignSelf: 'stretch', width: '100%' }}>
        <MegaMenuNavbar />
      </Box>

      <Container
        maxWidth="lg"
        sx={{
          pt: { xs: 3, md: 1.25 },
          pb: { xs: 4, md: 4 },
          flex: { xs: '0 0 auto', md: 1 },
          display: 'flex',
          alignItems: { xs: 'flex-start', md: 'center' },
          position: 'relative',
          zIndex: 1,
        }}
      >
        <Stack spacing={{ xs: 2, md: 2.5 }} sx={{ width: '100%' }}>
          {HERO_ANNOUNCEMENT === 'launch' ? (
            <Box sx={{ width: '100%' }}>
              <AnnouncementBar {...announcementLaunchPreset} sticky={false} persistDismiss={false} />
            </Box>
          ) : HERO_ANNOUNCEMENT === 'discount' ? (
            <Box sx={{ width: '100%' }}>
              <AnnouncementBar {...announcementDiscountPreset} sticky={false} persistDismiss={false} />
            </Box>
          ) : null}
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={{ xs: 4, md: 6 }} alignItems="center">
          <Box sx={{ flex: 1, py: { xs: 2, md: 0 } }}>
            <Stack spacing={2.5}>
              <Chip
                label="Website + Phone AI Agents"
                sx={{ width: 'fit-content', fontWeight: 600, bgcolor: 'rgba(255,255,255,0.16)', color: 'white', border: '1px solid rgba(255,255,255,0.35)' }}
              />
              <Typography component="h1" variant="h2" sx={{ fontWeight: 800, lineHeight: 1.1, maxWidth: 760, fontSize: { xs: theme.typography.h3.fontSize, md: theme.typography.h2.fontSize } }}>
                Askable by Gentic AI: grow revenue and cut response costs with voice-led AI agents
              </Typography>
              <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
                <Chip
                  label="Multilingual"
                  icon={<TranslateRoundedIcon sx={{ fontSize: 16 }} />}
                  size="small"
                  sx={{
                    bgcolor: 'rgba(255,255,255,0.16)',
                    color: 'white',
                    border: '1px solid rgba(255,255,255,0.35)',
                    '& .MuiChip-icon': { color: '#ffffff' },
                  }}
                />
                <Chip
                  label="Factual Answers"
                  icon={<FactCheckRoundedIcon sx={{ fontSize: 16 }} />}
                  size="small"
                  sx={{
                    bgcolor: 'rgba(255,255,255,0.16)',
                    color: 'white',
                    border: '1px solid rgba(255,255,255,0.35)',
                    '& .MuiChip-icon': { color: '#ffffff' },
                  }}
                />
                <Chip
                  label="CRM Integrations"
                  icon={<HubRoundedIcon sx={{ fontSize: 16 }} />}
                  size="small"
                  sx={{
                    bgcolor: 'rgba(255,255,255,0.16)',
                    color: 'white',
                    border: '1px solid rgba(255,255,255,0.35)',
                    '& .MuiChip-icon': { color: '#ffffff' },
                  }}
                />
              </Stack>
              <Typography sx={{ color: 'rgba(255,255,255,0.9)', fontSize: { xs: 16, md: 19 }, maxWidth: 760 }}>
                Askable helps SME teams handle inquiries in human-like voice and chat, qualify leads, and route high-intent buyers to humans with full context in seconds.
              </Typography>
              <Typography sx={{ color: 'rgba(255,255,255,0.95)', fontWeight: 700 }}>
                Outcome proof: Up to 60% fewer repetitive support tickets | Up to 25% higher lead conversion
              </Typography>
              <Stack spacing={1.5} sx={{ pt: 1, maxWidth: 560 }}>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                  <Button variant="contained" size="large" href={heroCtas.tryAgentDemo} sx={{ textTransform: 'none', flex: 1 }}>
                    Try Agent Demo
                  </Button>
                  <BookDemoCtaButton
                    source="hero"
                    variant="outlined"
                    size="large"
                    sx={{ textTransform: 'none', flex: 1, color: 'white', borderColor: 'white' }}
                  />
                </Stack>
                <Button variant="outlined" size="large" href={heroCtas.getInstantCallback} fullWidth sx={{ textTransform: 'none', color: 'white', borderColor: 'white' }}>
                  Get instant callback
                </Button>
              </Stack>
            </Stack>
          </Box>

          <Box sx={{ flex: 1, width: '100%' }}>
            <AskableDemo />
          </Box>
          </Stack>
        </Stack>
      </Container>
    </Box>
  );
}
