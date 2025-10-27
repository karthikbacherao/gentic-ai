'use client';

import React, { useEffect, useRef } from 'react';
import {
  Box,
  Container,
  Typography,
  Button,
  Stack,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import { styled } from '@mui/material/styles';

const HeroContainer = styled(Box)(({ theme }) => ({
  minHeight: '100vh',
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  background: 'linear-gradient(135deg, #0f0f23 0%, #1a1a2e 50%, #16213e 100%)',
  overflow: 'hidden',
  '&::before': {
    content: '""',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: `
      radial-gradient(circle at 20% 80%, rgba(79, 70, 229, 0.15) 0%, transparent 50%),
      radial-gradient(circle at 80% 20%, rgba(236, 72, 153, 0.15) 0%, transparent 50%),
      radial-gradient(circle at 40% 40%, rgba(124, 58, 237, 0.1) 0%, transparent 50%)
    `,
    pointerEvents: 'none',
  },
}));

const SoundWaveAnimation = styled(Box)(({ theme }) => ({
  position: 'absolute',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  pointerEvents: 'none',
  '&::before': {
    content: '""',
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: '200px',
    height: '200px',
    transform: 'translate(-50%, -50%)',
    borderRadius: '50%',
    border: '2px solid rgba(79, 70, 229, 0.3)',
    animation: 'pulse 2s infinite',
  },
  '&::after': {
    content: '""',
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: '300px',
    height: '300px',
    transform: 'translate(-50%, -50%)',
    borderRadius: '50%',
    border: '1px solid rgba(236, 72, 153, 0.2)',
    animation: 'pulse 3s infinite',
  },
  '@keyframes pulse': {
    '0%': {
      transform: 'translate(-50%, -50%) scale(1)',
      opacity: 1,
    },
    '100%': {
      transform: 'translate(-50%, -50%) scale(1.2)',
      opacity: 0,
    },
  },
}));

const ProductImageContainer = styled(Box)(({ theme }) => ({
  position: 'relative',
  width: '100%',
  maxWidth: '600px',
  height: '400px',
  margin: '0 auto',
  borderRadius: '20px',
  background: 'linear-gradient(145deg, rgba(255, 255, 255, 0.1), rgba(255, 255, 255, 0.05))',
  backdropFilter: 'blur(10px)',
  border: '1px solid rgba(255, 255, 255, 0.1)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  overflow: 'hidden',
  boxShadow: '0 20px 40px rgba(0, 0, 0, 0.3)',
}));

const VoiceAssistantIcon = styled(Box)(({ theme }) => ({
  width: '120px',
  height: '120px',
  borderRadius: '50%',
  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  position: 'relative',
  animation: 'float 3s ease-in-out infinite',
  '&::before': {
    content: '""',
    position: 'absolute',
    width: '100%',
    height: '100%',
    borderRadius: '50%',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    filter: 'blur(20px)',
    opacity: 0.5,
    zIndex: -1,
  },
  '@keyframes float': {
    '0%, 100%': {
      transform: 'translateY(0px)',
    },
    '50%': {
      transform: 'translateY(-10px)',
    },
  },
}));

const CTAButton = styled(Button)(({ theme }) => ({
  borderRadius: '50px',
  padding: '16px 40px',
  fontSize: '1.1rem',
  fontWeight: 600,
  textTransform: 'none',
  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  color: 'white',
  boxShadow: '0 8px 30px rgba(102, 126, 234, 0.4)',
  border: 'none',
  '&:hover': {
    background: 'linear-gradient(135deg, #5a6fd8 0%, #6a4190 100%)',
    boxShadow: '0 12px 40px rgba(102, 126, 234, 0.6)',
    transform: 'translateY(-2px)',
  },
  transition: 'all 0.3s ease',
}));

export const HeroSection: React.FC = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        
        containerRef.current.style.setProperty('--mouse-x', `${x}%`);
        containerRef.current.style.setProperty('--mouse-y', `${y}%`);
      }
    };

    const container = containerRef.current;
    if (container) {
      container.addEventListener('mousemove', handleMouseMove);
      return () => container.removeEventListener('mousemove', handleMouseMove);
    }
  }, []);

  return (
    <HeroContainer ref={containerRef}>
      <SoundWaveAnimation />
      <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 2 }}>
        <Stack
          spacing={6}
          alignItems="center"
          textAlign="center"
          sx={{ py: { xs: 4, md: 8 } }}
        >
          {/* Main Headline */}
          <Stack spacing={3} alignItems="center">
            <Typography
              variant={isMobile ? 'h2' : 'h1'}
              fontWeight={800}
              sx={{
                color: 'white',
                textShadow: '0 4px 20px rgba(0, 0, 0, 0.5)',
                background: 'linear-gradient(45deg, #ffffff 30%, #e0e7ff 90%)',
                backgroundClip: 'text',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                lineHeight: 1.1,
                maxWidth: 800,
              }}
            >
              Give Your Website a Voice.
            </Typography>
            
            <Typography
              variant={isMobile ? 'h6' : 'h5'}
              sx={{
                color: 'rgba(255, 255, 255, 0.8)',
                fontWeight: 400,
                maxWidth: 700,
                textShadow: '0 2px 10px rgba(0, 0, 0, 0.3)',
                lineHeight: 1.6,
              }}
            >
              Deploy a sophisticated Voice AI assistant on your website in minutes. 
              Askable engages visitors with instant, spoken answers, guides purchase 
              decisions, and delivers world-class support in multiple languages, 
              creating conversations that convert.
            </Typography>
          </Stack>

          {/* Product Visualization */}
          <ProductImageContainer>
            <Stack spacing={3} alignItems="center">
              <VoiceAssistantIcon>
                <Typography
                  variant="h3"
                  sx={{
                    color: 'white',
                    fontWeight: 700,
                    textShadow: '0 2px 10px rgba(0, 0, 0, 0.3)',
                  }}
                >
                  🎤
                </Typography>
              </VoiceAssistantIcon>
              <Typography
                variant="h6"
                sx={{
                  color: 'rgba(255, 255, 255, 0.9)',
                  fontWeight: 500,
                  textAlign: 'center',
                }}
              >
                Voice AI Assistant
              </Typography>
            </Stack>
          </ProductImageContainer>

          {/* Call to Action */}
          <CTAButton size="large">
            Hear it in Action
          </CTAButton>
        </Stack>
      </Container>
    </HeroContainer>
  );
};

export default HeroSection;
