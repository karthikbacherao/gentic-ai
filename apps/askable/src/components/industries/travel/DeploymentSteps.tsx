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
  Rocket,
  TrendingUp,
} from '@mui/icons-material';

export default function DeploymentSteps() {
  const theme = useTheme();

  const steps = [
    {
      icon: <Link sx={{ fontSize: '3rem', color: '#667eea' }} />,
      title: 'Connect Your Knowledge',
      description: 'In minutes, Askable securely learns everything. It reads your website, flight schedules, hotel amenities, and complex cancellation policies.',
    },
    {
      icon: <Rocket sx={{ fontSize: '3rem', color: '#764ba2' }} />,
      title: 'Activate Your Voice',
      description: 'Deploy the multilingual voice agent on your website. No coding required.',
    },
    {
      icon: <TrendingUp sx={{ fontSize: '3rem', color: '#FF6B6B' }} />,
      title: 'Convert & Optimize',
      description: 'Instantly start answering complex traveler queries 24/7. Use our analytics to see why customers drop off and optimize your funnel.',
    },
  ];

  return (
    <Box
      sx={{
        py: { xs: 8, md: 12 },
        background: 'linear-gradient(180deg, #f8fafc 0%, #e2e8f0 100%)',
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
            Deploy Your 24/7 AI Travel Expert in 3 Simple Steps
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
            Transform your customer experience in minutes, not months. Askable connects to your existing assets without complex integrations.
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

