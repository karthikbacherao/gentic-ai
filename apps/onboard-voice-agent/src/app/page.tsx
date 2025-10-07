'use client';

import React from 'react';
import {
  Box,
  Container,
  Typography,
  Stack,
  useTheme,
  useMediaQuery,
  Avatar,
  Button,
} from '@mui/material';
import Image from 'next/image';
import Link from 'next/link';
import { WaitlistForm } from '../components/WaitlistForm';

export default function HomePage() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  return (
    <Box
      sx={{
        minHeight: '100dvh',
        width: '100vw',
        margin: 0,
        padding: 0,
        background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 30%, #ec4899 70%, #f59e0b 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        overflow: 'hidden',
        '&::before': {
          content: '""',
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'radial-gradient(circle at 20% 80%, rgba(79, 70, 229, 0.2) 0%, transparent 50%), radial-gradient(circle at 80% 20%, rgba(236, 72, 153, 0.2) 0%, transparent 50%), radial-gradient(circle at 40% 40%, rgba(124, 58, 237, 0.15) 0%, transparent 50%)',
          pointerEvents: 'none',
        },
      }}
    >
      <Container
        maxWidth="md"
        sx={{
          position: 'relative',
          zIndex: 1,
          px: 0,
          transform: { xs: 'translateY(-4vh)', md: 'translateY(-8vh)' },
        }}
      >
        <Stack
          spacing={6}
          alignItems="center"
          textAlign="center"
          sx={{ py: { xs: 4, md: 8 } }}
        >
          {/* Logo */}
          <Stack spacing={1} alignItems="center">
            <Box
              sx={{
                position: 'relative',
                width: { xs: 80, sm: 80 },
                height: { xs: 80, sm: 80 },
              }}
            >
              <Image
                src="/gentic-logo.png"
                alt="Gentic Logo"
                fill
                style={{
                  objectFit: 'contain',
                  filter: 'drop-shadow(0 4px 20px rgba(0, 0, 0, 0.3))',
                }}
              />
            </Box>
            <Typography
              variant="caption"
              sx={{
                color: 'rgba(255, 255, 255, 0.7)',
                fontSize: '0.75rem',
                fontWeight: 500,
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
              }}
            >
              Onboarding Agent powered by Gentic
            </Typography>
          </Stack>

          {/* Main Heading */}
          <Stack spacing={3} alignItems="center">
            <Typography
              variant={isMobile ? 'h3' : 'h3'}
              fontWeight={700}
              sx={{
                color: 'white',
                textShadow: '0 4px 20px rgba(0, 0, 0, 0.3)',
                background: 'linear-gradient(45deg, #ffffff 30%, #f0f0f0 90%)',
                backgroundClip: 'text',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                lineHeight: 1.2,
                textAlign: 'center',
                maxWidth: 700,
                p: 2,
                mt: 0
              }}
            >
              Create AI-powered onboarding agents for your business
            </Typography>
            
            <Typography
              variant={isMobile ? 'h5' : 'h5'}
              sx={{
                color: 'rgba(255, 255, 255, 0.8)',
                fontWeight: 400,
                maxWidth: 500,
                textShadow: '0 1px 5px rgba(0, 0, 0, 0.2)',
                lineHeight: 1.5,
                textAlign: 'center',
              }}
            >
              Build custom onboarding flows with voice interaction and dynamic visual guidance
            </Typography>
          </Stack>

          {/* Demo Button */}
          <Box sx={{ mb: 3 }}>
            <Link href="/demo" passHref>
              <Button
                variant="contained"
                size="large"
                sx={{
                  py: 2,
                  px: 4,
                  fontSize: '1.1rem',
                  fontWeight: 600,
                  borderRadius: 3,
                  backgroundColor: 'rgba(255, 255, 255, 0.2)',
                  color: 'white',
                  border: '2px solid rgba(255, 255, 255, 0.3)',
                  backdropFilter: 'blur(10px)',
                  '&:hover': {
                    backgroundColor: 'rgba(255, 255, 255, 0.3)',
                    transform: 'translateY(-2px)',
                    boxShadow: '0 8px 25px rgba(0, 0, 0, 0.2)',
                  },
                  transition: 'all 0.2s ease-in-out',
                }}
              >
                Try the Onboarding Agent Demo
              </Button>
            </Link>
          </Box>

          {/* Waitlist Form */}
          <Box
            sx={{
              width: '100%',
              maxWidth: 500,
              p: 2,
              borderRadius: 4,
              backgroundColor: 'rgba(255, 255, 255, 0.1)',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
            }}
          >
            <WaitlistForm />
          </Box>

          {/* Additional Info */}
          <Typography
            variant="body2"
            sx={{
              color: 'rgba(255, 255, 255, 0.7)',
              fontSize: '0.9rem',
              maxWidth: 400,
            }}
          >
            Experience the future of customer onboarding with AI-powered voice agents and dynamic visual guidance.
          </Typography>
        </Stack>
      </Container>
    </Box>
  );
}


