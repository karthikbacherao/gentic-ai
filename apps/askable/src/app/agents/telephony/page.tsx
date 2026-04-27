'use client';

import React from 'react';
import { Box, Container, Stack, Typography } from '@mui/material';
import MegaMenuNavbar from '@/components/homepage-v2/MegaMenuNavbar';
import HomepageV3Footer from '@/components/homepage-v3/HomepageV3Footer';
import TelephonyAgentDemo from '@/components/homepage-v2/TelephonyAgentDemo';
import { askableHomepageV3Footer, askableHomepageV3Nav } from '@/cms/askable-homepage-v3';

export default function TelephonyAgentsPage() {
  const handleCallbackLead = React.useCallback(async ({ phone }: { phone: string; variant: 'gradient' | 'bordered' }) => {
    const response = await fetch('/api/twilio/create-call', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phoneNumber: phone,
        agentId: 'askable-sales',
        task: 'telephony-agents-page-callback',
      }),
    });
    if (!response.ok) {
      throw new Error('Unable to queue callback');
    }
  }, []);

  return (
    <Box sx={{ bgcolor: '#ffffff' }}>
      <Box sx={{ position: 'sticky', top: 0, zIndex: 50 }}>
        <MegaMenuNavbar />
      </Box>

      <Box sx={{ py: { xs: 7, md: 9 }, background: 'linear-gradient(180deg, #ede9fe 0%, #ffffff 100%)' }}>
        <Container maxWidth="lg">
          <Stack spacing={2}>
            <Typography variant="overline" sx={{ color: '#4c1d95', fontWeight: 700, letterSpacing: 1.2 }}>
              Telephony Agents
            </Typography>
            <Typography variant="h2" sx={{ fontWeight: 850, color: '#1e1b4b', lineHeight: 1.1 }}>
              AI voice agents for inbound and outbound telephony
            </Typography>
            <Typography sx={{ color: '#4b5563', maxWidth: 900 }}>
              Deploy natural voice agents that answer calls instantly, qualify intent, and route conversations to the
              right workflows or humans with full context.
            </Typography>
          </Stack>
        </Container>
      </Box>

      <Box sx={{ py: { xs: 6, md: 8 }, bgcolor: '#f8fafc' }}>
        <Container maxWidth="lg">
          <Stack spacing={2}>
            <Typography variant="h4" sx={{ fontWeight: 800, color: '#0f172a' }}>
              Common telephony use cases
            </Typography>
            <Typography sx={{ color: '#475569', maxWidth: 860 }}>
              Cover inbound reception, sales qualification, reminders, support triage, appointment scheduling, and
              outbound follow-ups with one configurable telephony agent stack.
            </Typography>
          </Stack>
        </Container>
      </Box>

      <Box sx={{ py: { xs: 6, md: 8 }, bgcolor: '#ffffff' }}>
        <Container maxWidth="md">
          <Stack spacing={2}>
            <Typography variant="h4" sx={{ fontWeight: 800, color: '#0f172a' }}>
              Instant call me back
            </Typography>
            <TelephonyAgentDemo onSubmitLead={handleCallbackLead} />
          </Stack>
        </Container>
      </Box>

      <HomepageV3Footer
        columns={askableHomepageV3Nav.megaMenu}
        brandLabel={askableHomepageV3Nav.brandLabel}
        brandSubscript={askableHomepageV3Nav.brandSubscript}
        links={askableHomepageV3Footer}
      />
    </Box>
  );
}
