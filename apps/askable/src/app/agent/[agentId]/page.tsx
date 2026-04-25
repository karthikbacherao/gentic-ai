import React from 'react';
import { Box, Container, Stack, Typography } from '@mui/material';
import MegaMenuNavbar from '@/components/homepage-v2/MegaMenuNavbar';
import AskableDemo from '@/components/homepage-v2/AskableDemo';

type AgentDemoPageProps = {
  params: Promise<{
    agentId: string;
  }>;
  searchParams?: Promise<{
    'auto-start'?: string;
  }>;
};

export default async function AgentDemoPage({ params, searchParams }: AgentDemoPageProps) {
  const resolvedParams = await params;
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const autoStart = resolvedSearchParams?.['auto-start'] === 'true';

  return (
    <Box sx={{ minHeight: '100vh', background: 'linear-gradient(180deg, #f4f6ff 0%, #ebe8ff 52%, #f4f6ff 100%)' }}>
      <Box sx={{ position: 'sticky', top: 0, zIndex: 50 }}>
        <MegaMenuNavbar />
      </Box>

      <Container maxWidth="lg" sx={{ py: { xs: 4, md: 6 } }}>
        <Stack spacing={2.5}>
          <Stack spacing={1}>
            <Typography variant="overline" sx={{ color: '#475569', fontWeight: 700, letterSpacing: 1.1 }}>
              Askable Agent Demo
            </Typography>
            <Typography variant="h3" sx={{ color: '#0f172a', fontWeight: 800 }}>
              Live conversation with `{resolvedParams.agentId}`
            </Typography>
          </Stack>

          <AskableDemo forcedAgentId={resolvedParams.agentId} autoStart={autoStart} />
        </Stack>
      </Container>
    </Box>
  );
}

