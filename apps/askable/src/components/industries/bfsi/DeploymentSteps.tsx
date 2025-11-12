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
  TrendingUp,
} from '@mui/icons-material';

export default function DeploymentSteps() {
  const theme = useTheme();

  const steps = [
    {
      icon: <Link sx={{ fontSize: '3rem', color: '#667eea' }} />,
      title: 'Instant Website Connection',
      description: 'Simply provide your existing website URL. Askable instantly crawls and ingests your entire site, policy documents, and FAQ pages, transforming them into its Knowledgeable Answering Engine—no complex data mapping required.',
    },
    {
      icon: <Settings sx={{ fontSize: '3rem', color: '#764ba2' }} />,
      title: 'Compliance Layering & Tuning',
      description: 'Use our pre-built BFSI compliance filters and industry-specific NLU models to ensure the AI\'s responses are compliant and context-aware. Review and validate sample responses to your most frequent high-risk queries.',
    },
    {
      icon: <TrendingUp sx={{ fontSize: '3rem', color: '#FF6B6B' }} />,
      title: 'Go Live & Analyze',
      description: 'Integrate the secure, single-line embed code into your website. The agent goes live 24/7. Begin tracking real-time conversations, trends, and the Detailed Analytics dashboard to optimize for FCR (First Contact Resolution) and cost deflection.',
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
            3️⃣ Deploy Askable in 3 Simple Steps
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
            Launch your intelligent voice AI channel in less time than it takes to onboard a new human agent.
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

