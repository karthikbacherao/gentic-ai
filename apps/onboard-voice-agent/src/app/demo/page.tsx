import React from 'react';
import Link from 'next/link';
import {
  Box,
  Container,
  Typography,
  Button,
  Stack,
  Card,
  CardContent,
  Grid,
  Chip,
} from '@mui/material';
import {
  Mic,
  SmartToy,
  Psychology,
  Speed,
} from '@mui/icons-material';

export default function DemoPage() {
  const features = [
    {
      icon: <Mic sx={{ fontSize: '2rem', color: '#4f46e5' }} />,
      title: 'Voice Interaction',
      description: 'Natural speech-to-text and text-to-speech capabilities for seamless conversation',
    },
    {
      icon: <SmartToy sx={{ fontSize: '2rem', color: '#7c3aed' }} />,
      title: 'AI-Powered',
      description: 'Intelligent conversation flow with contextual understanding and responses',
    },
    {
      icon: <Psychology sx={{ fontSize: '2rem', color: '#ec4899' }} />,
      title: 'Dynamic Display',
      description: 'Real-time visual updates that guide users through the onboarding process',
    },
    {
      icon: <Speed sx={{ fontSize: '2rem', color: '#f59e0b' }} />,
      title: 'Fast Setup',
      description: 'Quick and efficient onboarding that collects all necessary information',
    },
  ];

  return (
    <Box
      sx={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)',
        py: 8,
      }}
    >
      <Container maxWidth="lg">
        <Stack spacing={6} alignItems="center">
          {/* Header */}
          <Box textAlign="center">
            <Typography
              variant="h2"
              sx={{
                fontWeight: 700,
                color: '#1e293b',
                mb: 2,
                background: 'linear-gradient(45deg, #4f46e5 30%, #7c3aed 70%, #ec4899 100%)',
                backgroundClip: 'text',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              Onboarding Agent Demo
            </Typography>
            <Typography
              variant="h5"
              sx={{
                color: '#64748b',
                fontWeight: 400,
                maxWidth: 600,
                mx: 'auto',
              }}
            >
              Experience our AI-powered onboarding agent with voice interaction and dynamic visual guidance
            </Typography>
          </Box>

          {/* Demo Button */}
          <Box>
            <Link href="/onboard/test-agent" passHref>
              <Button
                variant="contained"
                size="large"
                sx={{
                  py: 2,
                  px: 4,
                  fontSize: '1.2rem',
                  fontWeight: 600,
                  borderRadius: 3,
                  background: 'linear-gradient(45deg, #4f46e5 30%, #7c3aed 70%, #ec4899 100%)',
                  '&:hover': {
                    transform: 'translateY(-2px)',
                    boxShadow: '0 8px 25px rgba(79, 70, 229, 0.3)',
                  },
                  transition: 'all 0.2s ease-in-out',
                }}
              >
                Try the Onboarding Agent
              </Button>
            </Link>
          </Box>

          {/* Features Grid */}
          <Grid container spacing={4} sx={{ mt: 4 }}>
            {features.map((feature, index) => (
              <Grid item xs={12} md={6} key={index}>
                <Card
                  sx={{
                    height: '100%',
                    borderRadius: 3,
                    border: '1px solid #e2e8f0',
                    '&:hover': {
                      transform: 'translateY(-4px)',
                      boxShadow: '0 12px 40px rgba(0, 0, 0, 0.1)',
                    },
                    transition: 'all 0.2s ease-in-out',
                  }}
                >
                  <CardContent sx={{ p: 3 }}>
                    <Stack spacing={2}>
                      <Box>{feature.icon}</Box>
                      <Typography
                        variant="h6"
                        sx={{
                          fontWeight: 600,
                          color: '#1e293b',
                        }}
                      >
                        {feature.title}
                      </Typography>
                      <Typography
                        variant="body2"
                        sx={{
                          color: '#64748b',
                          lineHeight: 1.6,
                        }}
                      >
                        {feature.description}
                      </Typography>
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>

          {/* Technical Details */}
          <Card
            sx={{
              width: '100%',
              borderRadius: 3,
              border: '1px solid #e2e8f0',
              backgroundColor: 'white',
            }}
          >
            <CardContent sx={{ p: 4 }}>
              <Typography
                variant="h5"
                sx={{
                  fontWeight: 600,
                  color: '#1e293b',
                  mb: 3,
                  textAlign: 'center',
                }}
              >
                Technical Features
              </Typography>
              
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6} md={3}>
                  <Chip
                    label="Next.js 15"
                    color="primary"
                    variant="outlined"
                    sx={{ mb: 1 }}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Chip
                    label="Material-UI"
                    color="secondary"
                    variant="outlined"
                    sx={{ mb: 1 }}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Chip
                    label="Web Speech API"
                    color="success"
                    variant="outlined"
                    sx={{ mb: 1 }}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Chip
                    label="Responsive Design"
                    color="warning"
                    variant="outlined"
                    sx={{ mb: 1 }}
                  />
                </Grid>
              </Grid>
            </CardContent>
          </Card>

          {/* Instructions */}
          <Box
            sx={{
              backgroundColor: '#f8fafc',
              borderRadius: 3,
              p: 4,
              border: '1px solid #e2e8f0',
              maxWidth: 800,
            }}
          >
            <Typography
              variant="h6"
              sx={{
                fontWeight: 600,
                color: '#1e293b',
                mb: 2,
                textAlign: 'center',
              }}
            >
              How to Use
            </Typography>
            <Stack spacing={2}>
              <Typography variant="body2" sx={{ color: '#64748b' }}>
                1. Click "Try the Onboarding Agent" to start the demo
              </Typography>
              <Typography variant="body2" sx={{ color: '#64748b' }}>
                2. Allow microphone access when prompted for voice features
              </Typography>
              <Typography variant="body2" sx={{ color: '#64748b' }}>
                3. Answer questions by clicking options or using voice input
              </Typography>
              <Typography variant="body2" sx={{ color: '#64748b' }}>
                4. Watch the dynamic display panel update with contextual information
              </Typography>
              <Typography variant="body2" sx={{ color: '#64748b' }}>
                5. Track your progress in the left panel as you complete the onboarding
              </Typography>
            </Stack>
          </Box>
        </Stack>
      </Container>
    </Box>
  );
}
