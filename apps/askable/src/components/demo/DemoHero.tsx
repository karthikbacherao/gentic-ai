'use client';

import React, { useState } from 'react';
import {
  Box,
  Typography,
  Fab,
} from '@mui/material';
import {
  Mic,
} from '@mui/icons-material';
import Image from 'next/image';
import DemoVoiceDemoDrawer from './DemoVoiceDemoDrawer';
import { trackDemoButtonClick } from '@/lib/utils/analytics';
import { AgentConfig } from '@/app/demo/[slug]/getAgentConfig';

interface DemoHeroProps {
  agentConfig: AgentConfig;
  /** When true, the askable-ws script is used instead of the client-side drawer; hide Fab and drawer. */
  useAskableWsWidget?: boolean;
}

export default function DemoHero({ agentConfig, useAskableWsWidget = false }: DemoHeroProps) {
  const [isDemoOpen, setIsDemoOpen] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);

  const handleDemoClick = () => {
    trackDemoButtonClick('half');
    setIsFullScreen(false);
    setIsDemoOpen(true);
  };

  const handleOpenDemo = (fullScreen: boolean) => {
    setIsFullScreen(fullScreen);
    setIsDemoOpen(true);
  };

  // Support both new structure (desktopScreenshotUrl/mobileScreenshotUrl) and legacy (screenshot_url)
  const desktopScreenshot = agentConfig.desktopScreenshotUrl || agentConfig.screenshot_url;
  const mobileScreenshot = agentConfig.mobileScreenshotUrl;
  const hasMobileScreenshot = !!mobileScreenshot;

  return (
    <>
      <Box
        sx={{
          position: 'relative',
          width: '100%',
          minHeight: '100vh',
        }}
      >
        {/* Homepage Screenshot Background */}
        <Box
          sx={{
            position: 'relative',
            width: '100%',
            minHeight: '100vh',
            zIndex: 0,
          }}
        >
          {/* Mobile Screenshot - shown on mobile devices when available */}
          {hasMobileScreenshot && (
            <Box
              sx={{
                display: { xs: 'block', md: 'none' },
                position: 'relative',
                width: '100%',
                minHeight: '100vh',
              }}
            >
              <Image
                src={mobileScreenshot}
                alt={`${agentConfig.business_info?.business_name || agentConfig.slug} Homepage (Mobile)`}
                fill
                sizes="100vw"
                style={{
                  objectFit: 'cover',
                  objectPosition: 'top',
                }}
                priority
              />
            </Box>
          )}
          {/* Desktop Screenshot - shown on desktop devices, or on all devices if no mobile screenshot */}
          <Box
            sx={{
              display: { xs: hasMobileScreenshot ? 'none' : 'block', md: 'block' },
              position: 'relative',
              width: '100%',
              minHeight: '100vh',
            }}
          >
            <Image
              src={desktopScreenshot}
              alt={`${agentConfig.business_info?.business_name || agentConfig.slug} Homepage`}
              fill
              sizes="100vw"
              style={{
                objectFit: 'cover',
                objectPosition: 'top',
              }}
              priority
            />
          </Box>
        </Box>

        {/* Floating Demo Callout - Bottom Right; for askable-ws, callout sits above the widget mic button */}
        <Box
          sx={{
            position: 'fixed',
            bottom: useAskableWsWidget ? 140 : 24,
            right: 24,
            zIndex: 1000,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-end',
            gap: 2,
          }}
        >
          <Box
            sx={{
              px: 3,
              py: 1.5,
              borderRadius: 3,
              background: 'rgba(255, 255, 255, 0.95)',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)',
              border: '3px solid #FF6B6B',
              position: 'relative',
              animation: 'bounce 2s infinite',
              '@keyframes bounce': {
                '0%, 100%': { transform: 'translateY(0)' },
                '50%': { transform: 'translateY(-10px)' },
              },
              '&::after': {
                content: '""',
                position: 'absolute',
                bottom: -8,
                right: 40,
                width: 0,
                height: 0,
                borderLeft: '8px solid transparent',
                borderRight: '8px solid transparent',
                borderTop: '8px solid #FF6B6B',
              },
            }}
          >
            <Typography
              variant="h6"
              sx={{
                color: '#3F2079',
                fontWeight: 700,
                fontSize: { xs: '0.9rem', sm: '1rem', md: '1.1rem' },
                textAlign: 'center',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
                whiteSpace: 'nowrap',
              }}
            >
              👆 Click Here to Start Demo
            </Typography>
          </Box>
          {!useAskableWsWidget && (
            <Fab
              onClick={handleDemoClick}
              sx={{
                width: { xs: 80, sm: 100, md: 120 },
                height: { xs: 80, sm: 100, md: 120 },
                background: 'linear-gradient(45deg, #FF6B6B, #FF8E53)',
                boxShadow: '0 8px 32px rgba(255, 107, 107, 0.5)',
                animation: 'pulse 2s infinite',
                transition: 'all 0.3s ease',
                '&:hover': {
                  transform: 'scale(1.1)',
                  boxShadow: '0 12px 40px rgba(255, 107, 107, 0.7)',
                },
                '@keyframes pulse': {
                  '0%': { boxShadow: '0 0 0 0 rgba(255, 107, 107, 0.7)' },
                  '70%': { boxShadow: '0 0 0 30px rgba(255, 107, 107, 0)' },
                  '100%': { boxShadow: '0 0 0 0 rgba(255, 107, 107, 0)' },
                },
              }}
            >
              <Mic sx={{ fontSize: { xs: '2.5rem', sm: '3rem', md: '3.5rem' }, color: 'white' }} />
            </Fab>
          )}
        </Box>
      </Box>

      {!useAskableWsWidget && (
        <DemoVoiceDemoDrawer
          open={isDemoOpen}
          onClose={() => setIsDemoOpen(false)}
          fullScreen={isFullScreen}
          agentConfig={agentConfig}
        />
      )}
    </>
  );
}

