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
  Psychology,
  Translate,
  AccessTime,
} from '@mui/icons-material';

export default function WhyVoiceAI() {
  const theme = useTheme();

  const features = [
    {
      icon: <Psychology sx={{ fontSize: '3rem', color: '#667eea' }} />,
      title: 'Intelligent, Natural Language',
      description: 'Answers detailed, nuanced queries on Vastu compliance, carpet area calculations, and project RERA status with the authority of a senior sales agent.',
    },
    {
      icon: <Translate sx={{ fontSize: '3rem', color: '#764ba2' }} />,
      title: 'Multilingual Support',
      description: 'Engages global audiences, including NRIs, in their native language, reducing the barrier to entry for international investment.',
    },
    {
      icon: <AccessTime sx={{ fontSize: '3rem', color: '#FF6B6B' }} />,
      title: 'Always On, Always Accurate',
      description: 'Provides 24/7, non-stop support that scales instantly during new project launches, ensuring no lead is ever missed due to time zones or high-volume traffic.',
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
            Why Voice AI is Critical for High-Involvement Sales
          </Typography>
          <Typography
            variant="h6"
            sx={{
              color: '#4a5568',
              maxWidth: 800,
              mx: 'auto',
              lineHeight: 1.6,
              mb: 4,
            }}
          >
            Your customers, especially in high-value, high-involvement purchases like real estate, expect instant, knowledgeable, and multilingual communication. Askable adds a Voice AI Channel that handles the complexity of the sector, giving your customers the trust and clarity they need to commit.
          </Typography>
        </Box>

        <Grid container spacing={4}>
          {features.map((feature, index) => (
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
                    {feature.icon}
                  </Box>
                  
                  <Typography
                    variant="h5"
                    sx={{
                      fontWeight: 600,
                      color: '#1a202c',
                      mb: 2,
                    }}
                  >
                    {feature.title}
                  </Typography>
                  
                  <Typography
                    variant="body1"
                    sx={{
                      color: '#4a5568',
                      lineHeight: 1.6,
                    }}
                  >
                    {feature.description}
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

