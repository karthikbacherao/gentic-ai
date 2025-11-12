'use client';

import React from 'react';
import {
  Box,
  Container,
  Typography,
  Grid,
  Card,
  CardContent,
  useTheme,
} from '@mui/material';
import {
  Link,
  Settings,
  Rocket,
} from '@mui/icons-material';

export default function DeploymentSteps() {
  const theme = useTheme();

  const steps = [
    {
      icon: <Link sx={{ fontSize: '3rem', color: '#667eea' }} />,
      title: 'Connect Your Website',
      description: 'Provide Askable with the link to your existing website (including brochures, FAQs, property details, and lease documents). The AI instantly creates a Product Knowledge Base.',
    },
    {
      icon: <Settings sx={{ fontSize: '3rem', color: '#764ba2' }} />,
      title: 'Define Your Voice',
      description: 'Customize the voice agent\'s tone, language support (e.g., English, Hindi, Marathi, etc.), and initial qualification script (e.g., "What is your budget?").',
    },
    {
      icon: <Rocket sx={{ fontSize: '3rem', color: '#FF6B6B' }} />,
      title: 'Embed and Go Live',
      description: 'Receive a simple JavaScript snippet. Paste it into your website\'s header. Askable is now live, providing 24/7 voice and text support.',
    },
  ];

  return (
    <Box
      sx={{
        py: { xs: 8, md: 12 },
        background: 'white',
      }}
    >
      <Container maxWidth="lg">
        <Box sx={{ textAlign: 'center', mb: 8 }}>
          <Typography
            variant="h2"
            sx={{
              fontSize: { xs: '2rem', md: '3rem' },
              fontWeight: 700,
              color: '#1a202c',
              mb: 3,
            }}
          >
            ⚙️ Deployment: Go Live in 3 Simple Steps
          </Typography>
          <Typography
            variant="h6"
            sx={{
              color: '#4a5568',
              maxWidth: 800,
              mx: 'auto',
              lineHeight: 1.6,
              mb: 2,
            }}
          >
            Launch your Voice AI channel without costly, multi-month integration projects.
          </Typography>
        </Box>

        <Grid container spacing={4}>
          {steps.map((step, index) => (
            <Grid key={index} size={{ xs: 12, md: 4 }}>
              <Card
                sx={{
                  height: '100%',
                  borderRadius: 3,
                  boxShadow: '0 10px 40px rgba(0, 0, 0, 0.1)',
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    transform: 'translateY(-8px)',
                    boxShadow: '0 20px 60px rgba(0, 0, 0, 0.15)',
                  },
                }}
              >
                <CardContent sx={{ p: 4, height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
                  <Box sx={{ mb: 3 }}>
                    {step.icon}
                  </Box>
                  
                  <Typography
                    variant="h5"
                    sx={{
                      fontWeight: 600,
                      color: '#1a202c',
                      mb: 2,
                    }}
                  >
                    {step.title}
                  </Typography>
                  
                  <Typography
                    variant="body1"
                    sx={{
                      color: '#4a5568',
                      lineHeight: 1.6,
                    }}
                  >
                    {step.description}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>
    </Box>
  );
}

