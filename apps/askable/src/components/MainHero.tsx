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
  Mic,
  VolumeUp,
  Psychology,
  TrendingUp,
} from '@mui/icons-material';
import VoiceDemoDrawer from './VoiceDemoDrawer';
import AskableHeader from './AskableHeader';
import FloatingVoiceButton from './FloatingVoiceButton';

interface MainHeroProps {
  /** When true, use askable-ws widget (Script on page); hide drawer and floating button. */
  useAskableWsWidget?: boolean;
}

export default function MainHero({ useAskableWsWidget = false }: MainHeroProps = {}) {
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

  return (
    <>
      <Box
        sx={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          minHeight: '100vh',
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
        <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', py: { xs: 6, md: 6 }, px: { xs: 2, sm: 3, md: 0 } }}>
          <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 1 }}>
            <Grid container spacing={4} alignItems="center">
              <Grid size={{ xs: 12, md: 6 }}>
                <Box sx={{ mb: 4, px: { xs: 2, sm: 0 } }}>
                  <Typography
                    variant="h1"
                    sx={{
                      fontSize: { xs: '2.2rem', sm: '2.8rem', md: '3.5rem', lg: '4rem' },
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
                    Give Your Website a{' '}
                    <Box
                      component="span"
                      sx={{
                        display: 'inline',
                        WebkitFontSmoothing: 'antialiased',
                        MozOsxFontSmoothing: 'grayscale',
                        textRendering: 'optimizeLegibility',
                      }}
                    >
                    Voice.
                    </Box>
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
                    Not just another chatbot. Askable adds a 
                    voice AI channel to your website that understands your business, speaks multiple languages, 
                    and converts visitors into customers 24/7.
                  </Typography>

                  <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mb: 4 }}>
                    <Button
                      variant="contained"
                      size="large"
                      onClick={handleDemoClick}
                      startIcon={<Mic />}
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
                      Hear It In Action
                    </Button>
                    
                    <Button
                      variant="outlined"
                      size="large"
                      href="#solutions"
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
                      Learn More
                    </Button>
                  </Box>

                  <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <VolumeUp sx={{ color: '#FFD700', fontSize: '1.5rem' }} />
                      <Typography variant="body1" sx={{ color: 'white', fontWeight: 500 }}>
                        Multilingual Support
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Psychology sx={{ color: '#FFD700', fontSize: '1.5rem' }} />
                      <Typography variant="body1" sx={{ color: 'white', fontWeight: 500 }}>
                       Knowledgeable Answers 
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <TrendingUp sx={{ color: '#FFD700', fontSize: '1.5rem' }} />
                      <Typography variant="body1" sx={{ color: 'white', fontWeight: 500 }}>
                        Instant Setup
                      </Typography>
                    </Box>
                  </Box>
                </Box>
              </Grid>
              
              <Grid size={{ xs: 12, md: 6 }}>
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
                <VoiceDemoDrawer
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