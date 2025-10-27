'use client';

import React from 'react';
import {
  Box,
  Container,
  Typography,
  Stack,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import { WaitlistForm } from '@/components/WaitlistForm';

const CTAContainer = styled(Box)(({ theme }) => ({
  padding: '80px 0',
  background: 'linear-gradient(135deg, #0f0f23 0%, #1a1a2e 50%, #16213e 100%)',
  position: 'relative',
  overflow: 'hidden',
  '&::before': {
    content: '""',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: `
      radial-gradient(circle at 20% 80%, rgba(79, 70, 229, 0.2) 0%, transparent 50%),
      radial-gradient(circle at 80% 20%, rgba(236, 72, 153, 0.2) 0%, transparent 50%),
      radial-gradient(circle at 40% 40%, rgba(124, 58, 237, 0.15) 0%, transparent 50%)
    `,
    pointerEvents: 'none',
  },
}));

const FormContainer = styled(Box)(({ theme }) => ({
  maxWidth: '500px',
  margin: '0 auto',
  padding: '40px',
  borderRadius: '20px',
  background: 'rgba(255, 255, 255, 0.1)',
  backdropFilter: 'blur(20px)',
  border: '1px solid rgba(255, 255, 255, 0.2)',
  boxShadow: '0 20px 40px rgba(0, 0, 0, 0.3)',
}));

export const CTASection: React.FC = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  return (
    <CTAContainer>
      <Container maxWidth="md">
        <Stack spacing={6} alignItems="center" textAlign="center">
          {/* Section Header */}
          <Stack spacing={3} alignItems="center">
            <Typography
              variant={isMobile ? 'h3' : 'h2'}
              fontWeight={700}
              sx={{
                color: 'white',
                textShadow: '0 4px 20px rgba(0, 0, 0, 0.5)',
                background: 'linear-gradient(45deg, #ffffff 30%, #e0e7ff 90%)',
                backgroundClip: 'text',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                lineHeight: 1.2,
                maxWidth: 800,
              }}
            >
              Ready to Give Your Website a Voice?
            </Typography>
            
            <Typography
              variant={isMobile ? 'h6' : 'h5'}
              sx={{
                color: 'rgba(255, 255, 255, 0.8)',
                fontWeight: 400,
                maxWidth: 600,
                textShadow: '0 2px 10px rgba(0, 0, 0, 0.3)',
                lineHeight: 1.6,
              }}
            >
              Join thousands of businesses already using Askable to transform 
              their customer experience and drive real results.
            </Typography>
          </Stack>

          {/* Waitlist Form */}
          <FormContainer>
            <Stack spacing={3} alignItems="center">
              <Typography
                variant="h5"
                fontWeight={600}
                sx={{
                  color: 'white',
                  textShadow: '0 2px 10px rgba(0, 0, 0, 0.3)',
                }}
              >
                Join the Waitlist
              </Typography>
              <Typography
                variant="body1"
                sx={{
                  color: 'rgba(255, 255, 255, 0.7)',
                  textAlign: 'center',
                  lineHeight: 1.5,
                }}
              >
                Get exclusive early access and be the first to deploy 
                Voice AI on your website.
              </Typography>
              <WaitlistForm />
            </Stack>
          </FormContainer>

          {/* Additional Benefits */}
          <Stack spacing={2} alignItems="center">
            <Typography
              variant="body2"
              sx={{
                color: 'rgba(255, 255, 255, 0.6)',
                fontSize: '0.9rem',
                textAlign: 'center',
                maxWidth: 400,
              }}
            >
              ✓ Free setup and configuration
            </Typography>
            <Typography
              variant="body2"
              sx={{
                color: 'rgba(255, 255, 255, 0.6)',
                fontSize: '0.9rem',
                textAlign: 'center',
                maxWidth: 400,
              }}
            >
              ✓ Priority support during launch
            </Typography>
            <Typography
              variant="body2"
              sx={{
                color: 'rgba(255, 255, 255, 0.6)',
                fontSize: '0.9rem',
                textAlign: 'center',
                maxWidth: 400,
              }}
            >
              ✓ Special launch pricing
            </Typography>
          </Stack>
        </Stack>
      </Container>
    </CTAContainer>
  );
};

export default CTASection;
