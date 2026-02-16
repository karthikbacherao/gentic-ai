'use client';

import React, { useState } from 'react';
import {
  Box,
  Container,
  Typography,
  Button,
  Grid,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import {
  ShoppingCart,
  Mic,
} from '@mui/icons-material';
import AskableHeader from '../../AskableHeader';
import EcommerceVoiceDemoDrawer from './EcommerceVoiceDemoDrawer';
import FloatingVoiceButton from '../../FloatingVoiceButton';

interface EcommerceHeroProps {
  /** When true, use askable-ws widget (Script on page); hide drawer and floating button. */
  useAskableWsWidget?: boolean;
}

export default function EcommerceHero({ useAskableWsWidget = false }: EcommerceHeroProps = {}) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [isDemoOpen, setIsDemoOpen] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);

  const handleDemoClick = () => {
    if (useAskableWsWidget) {
      if (typeof window !== 'undefined' && (window as any).askableWSWidget?.openAndStart) {
        (window as any).askableWSWidget.openAndStart();
      }
      return;
    }
    setIsFullScreen(false);
    setIsDemoOpen(true);
  };

  const handleOpenDemo = (fullScreen: boolean) => {
    if (useAskableWsWidget) return;
    setIsFullScreen(fullScreen);
    setIsDemoOpen(true);
  };

  const handleScrollToDemo = () => {
    const element = document.getElementById('demo-form');
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <>
      <Box
        sx={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          minHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          position: 'relative',
          overflow: 'hidden',
          '&::before': {
            content: '""',
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'radial-gradient(circle at 20% 80%, rgba(120, 119, 198, 0.3) 0%, transparent 50%), radial-gradient(circle at 80% 20%, rgba(255, 119, 198, 0.3) 0%, transparent 50%)',
            pointerEvents: 'none',
          },
        }}
      >
      <AskableHeader />
      <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', py: { xs: 6, md: 8 }, px: { xs: 2, sm: 3, md: 0 } }}>
        <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 1 }}>
          <Grid container spacing={4} alignItems="center">
            <Grid size={{ xs: 12, md: 8 }}>
              <Box sx={{ mb: 4, px: { xs: 2, sm: 0 } }}>
                <Typography
                  variant="h1"
                  sx={{
                    fontSize: { xs: '2rem', sm: '2.5rem', md: '3.5rem', lg: '4rem' },
                    fontWeight: 800,
                    color: 'white',
                    lineHeight: 1.1,
                    mb: 3,
                    textShadow: '0 2px 4px rgba(0,0,0,0.3)',
                    fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
                    WebkitFontSmoothing: 'antialiased',
                    MozOsxFontSmoothing: 'grayscale',
                    textRendering: 'optimizeLegibility',
                  }}
                >
                  Your E-commerce Site Has a 70% Cart Abandonment Rate. We Fix That.
                </Typography>
                
                <Typography
                  variant="h5"
                  sx={{
                    color: 'rgba(255, 255, 255, 0.9)',
                    mb: 4,
                    fontWeight: 400,
                    lineHeight: 1.6,
                    fontSize: { xs: '1rem', sm: '1.1rem', md: '1.3rem' },
                    fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
                    WebkitFontSmoothing: 'antialiased',
                    MozOsxFontSmoothing: 'grayscale',
                    textRendering: 'optimizeLegibility',
                  }}
                >
                  Stop deploying simple "chatbots" that only find keywords. Install Askable—an intelligent Voice AI agent that becomes a 24/7 expert sales consultant. It understands your entire product catalog, speaks your customers' native languages, and converts browsing visitors into paying customers.
                </Typography>

                <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mb: 4 }}>
                  <Button
                    variant="contained"
                    size="large"
                    onClick={handleDemoClick}
                    startIcon={<ShoppingCart />}
                    sx={{
                      background: 'linear-gradient(45deg, #FF6B6B, #FF8E53)',
                      color: 'white',
                      px: 4,
                      py: 1.5,
                      fontSize: '1.1rem',
                      fontWeight: 600,
                      borderRadius: 3,
                      boxShadow: '0 8px 32px rgba(255, 107, 107, 0.3)',
                      '&:hover': {
                        background: 'linear-gradient(45deg, #FF5252, #FF7043)',
                        transform: 'translateY(-2px)',
                        boxShadow: '0 12px 40px rgba(255, 107, 107, 0.4)',
                      },
                      transition: 'all 0.3s ease',
                    }}
                  >
                    Book Your E-commerce Revenue Demo
                  </Button>
                  
                  <Button
                    variant="outlined"
                    size="large"
                    href="#deployment"
                    sx={{
                      borderColor: 'white',
                      color: 'white',
                      px: 4,
                      py: 1.5,
                      fontSize: '1.1rem',
                      fontWeight: 600,
                      borderRadius: 3,
                      borderWidth: 2,
                      '&:hover': {
                        borderColor: 'white',
                        backgroundColor: 'rgba(255, 255, 255, 0.1)',
                        borderWidth: 2,
                      },
                    }}
                  >
                    See how it works in 3 steps
                  </Button>
                </Box>
              </Box>
            </Grid>
            
            <Grid size={{ xs: 12, md: 4 }}>
              <Box
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  alignItems: 'center',
                  position: 'relative',
                  px: { xs: 2, sm: 0 },
                }}
              >
                <Box
                  onClick={handleDemoClick}
                  sx={{
                    width: { xs: 250, sm: 300, md: 400, lg: 500 },
                    height: { xs: 250, sm: 300, md: 400, lg: 500 },
                    borderRadius: '50%',
                    background: 'linear-gradient(45deg, rgba(255, 255, 255, 0.1), rgba(255, 255, 255, 0.05))',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    position: 'relative',
                    cursor: 'pointer',
                    animation: 'pulse 2s infinite',
                    transition: 'all 0.3s ease',
                    '&:hover': {
                      transform: 'scale(1.05)',
                      background: 'linear-gradient(45deg, rgba(255, 255, 255, 0.15), rgba(255, 255, 255, 0.08))',
                    },
                    '@keyframes pulse': {
                      '0%': {
                        boxShadow: '0 0 0 0 rgba(255, 255, 255, 0.7)',
                      },
                      '70%': {
                        boxShadow: '0 0 0 20px rgba(255, 255, 255, 0)',
                      },
                      '100%': {
                        boxShadow: '0 0 0 0 rgba(255, 255, 255, 0)',
                      },
                    },
                  }}
                >
                  <Mic
                    sx={{
                      fontSize: { xs: '3rem', sm: '4rem', md: '6rem', lg: '8rem' },
                      color: 'white',
                      opacity: 0.8,
                    }}
                  />
                </Box>
                
                <Typography
                  variant="body2"
                  sx={{
                    color: 'rgba(255, 255, 255, 0.8)',
                    textAlign: 'center',
                    mt: 3,
                    fontSize: { xs: '0.875rem', md: '1rem' },
                    fontStyle: 'italic',
                  }}
                >
                  Click the microphone to start demo
                </Typography>
              </Box>
            </Grid>
          </Grid>
        </Container>
      </Box>
    </Box>

    {!useAskableWsWidget && (
      <>
        <EcommerceVoiceDemoDrawer
          open={isDemoOpen}
          onClose={() => setIsDemoOpen(false)}
          fullScreen={isFullScreen}
        />
        <FloatingVoiceButton onOpenDemo={handleOpenDemo} />
      </>
    )}
    </>
  );
}

