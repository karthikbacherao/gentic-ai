'use client';

import * as React from 'react';
import { alpha, Box, Container, Stack, Typography } from '@mui/material';
import TelephonyAgentDemo, { type TelephonyDemoVariant } from './TelephonyAgentDemo';

function getTelephonyVariant(): TelephonyDemoVariant {
  return 'gradient';
}

export default function TelephonySection() {
  const [variant, setVariant] = React.useState<TelephonyDemoVariant>('gradient');

  React.useEffect(() => {
    setVariant(getTelephonyVariant());
  }, []);

  const handleCallbackLead = React.useCallback(
    async ({ phone }: { phone: string; variant: TelephonyDemoVariant }) => {
      const response = await fetch('/api/twilio/create-call', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phoneNumber: phone,
          agentId: 'askable-sales',
          task: 'homepage-instant-callback',
        }),
      });

      if (!response.ok) {
        throw new Error('Unable to queue callback');
      }
    },
    []
  );

  return (
    <Box
      id="instant-callback"
      sx={{
        py: { xs: 7, md: 9 },
        background: (theme) =>
          `linear-gradient(180deg, ${alpha(theme.palette.primary.light, 0.08)} 0%, ${alpha(theme.palette.secondary.light, 0.08)} 100%)`,
      }}
    >
      <Container maxWidth="lg">
        <Stack spacing={3.2} alignItems="center">
          <Stack spacing={1.5} alignItems="center">
            <Typography variant="overline" sx={{ color: '#475569', letterSpacing: 1.2, fontWeight: 700 }}>
              Telephony Agents
            </Typography>
            <Typography
              variant="h3"
              sx={{ fontWeight: 800, color: '#0f172a', lineHeight: 1.12, maxWidth: 920, textAlign: 'center' }}
            >
              Add instant callback voice agents for inbound and outbound support
            </Typography>
            <Typography sx={{ color: '#475569', maxWidth: 900, fontSize: { xs: 15, md: 17 }, textAlign: 'center' }}>
              Capture leads from missed calls, route support requests intelligently, and keep your queue moving with
              AI telephony agents that sound natural and respond in real time.
            </Typography>
          </Stack>

          <Box sx={{ width: '100%', maxWidth: (theme) => `${theme.breakpoints.values.md}px`, mx: 'auto' }}>
            <TelephonyAgentDemo variant={variant} onSubmitLead={handleCallbackLead} />
          </Box>
        </Stack>
      </Container>
    </Box>
  );
}

