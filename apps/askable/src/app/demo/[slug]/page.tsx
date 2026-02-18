import React from 'react';
import { Box, Typography, Container } from '@mui/material';
import Script from 'next/script';
import DemoHero from '@/components/demo/DemoHero';
import SimpleFooter from '@/components/SimpleFooter';
import { getAgentConfig } from './getAgentConfig';

interface DemoPageProps {
  params: Promise<{
    slug: string;
  }>;
}

export default async function DemoPage({ params }: DemoPageProps) {
  const { slug } = await params;

  try {
    const agentConfig = await getAgentConfig(slug);
    const useAskableWsWidget = agentConfig.isLegacyAgent === false;

    return (
      <Box
        sx={{
          margin: 0,
          padding: 0,
          overflowX: 'hidden',
        }}
      >
        <DemoHero agentConfig={agentConfig} useAskableWsWidget={useAskableWsWidget} />
        {useAskableWsWidget && (
          <Script
            src="/versions/v0.1.2/askable-ws.js"
            data-site-id={slug}
            data-widget-type="ws"
            crossOrigin="anonymous"
            strategy="afterInteractive"
          />
        )}
        <SimpleFooter />
      </Box>
    );
  } catch (error) {
    return (
      <Box
        sx={{
          margin: 0,
          padding: 0,
          overflowX: 'hidden',
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        }}
      >
        <Container maxWidth="sm">
          <Box sx={{ textAlign: 'center', color: 'white', px: 3 }}>
            <Typography
              variant="h1"
              sx={{
                fontSize: { xs: '2rem', sm: '2.5rem', md: '3rem' },
                fontWeight: 800,
                mb: 2,
                color: 'white',
              }}
            >
              Demo Not Found
            </Typography>
            <Typography
              variant="body1"
              sx={{
                color: 'rgba(255, 255, 255, 0.9)',
                fontSize: { xs: '1rem', sm: '1.1rem' },
              }}
            >
              The demo you're looking for doesn't exist or has been removed.
            </Typography>
          </Box>
        </Container>
      </Box>
    );
  }
}

