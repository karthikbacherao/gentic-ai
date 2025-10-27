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
  Translate,
  Speed,
  Psychology,
  Analytics,
  Security,
  Support,
} from '@mui/icons-material';

export default function KeyCapabilities() {
  const theme = useTheme();

  const capabilities = [
    {
      icon: <Translate sx={{ fontSize: '2.5rem', color: '#667eea' }} />,
      title: 'Multilingual Conversational Answers',
      description: 'Communicate with your global audience in their native language. Our AI understands context and cultural nuances to deliver natural, accurate responses.',
    },
    {
      icon: <Speed sx={{ fontSize: '2.5rem', color: '#764ba2' }} />,
      title: 'Instant Website Connection',
      description: 'Transform your existing website into a knowledge source in minutes. No complex integrations - just connect and start conversing.',
    },
    {
      icon: <Psychology sx={{ fontSize: '2.5rem', color: '#FF6B6B' }} />,
      title: 'Advanced NLU',
      description: 'Natural Language Understanding that goes beyond keywords. Our AI comprehends intent, context, and sentiment to provide relevant responses.',
    },
    {
      icon: <Support sx={{ fontSize: '2.5rem', color: '#4CAF50' }} />,
      title: 'Always On Assistance',
      description: 'Never miss a customer inquiry. Provide round-the-clock support that scales with your business without additional staffing costs.',
    },
    {
      icon: <Analytics sx={{ fontSize: '2.5rem', color: '#FF9800' }} />,
      title: 'Detailed Analytics',
      description: 'Track conversations, identify trends, and optimize your AI performance. Get insights that drive business decisions and improvements.',
    },
    {
      icon: <Security sx={{ fontSize: '2.5rem', color: '#9C27B0' }} />,
      title: 'Product Knowledge Base',
      description: 'Deep understanding of your products and services. Deliver accurate, up-to-date information that builds customer trust and confidence.',
    }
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
            Powerful Features That Drive Results
          </Typography>
          <Typography
            variant="h6"
            sx={{
              color: '#4a5568',
              maxWidth: 700,
              mx: 'auto',
              lineHeight: 1.6,
            }}
          >
            Built with enterprise-grade technology, Askable delivers intelligent 
            conversations that understand your business and delight your customers.
          </Typography>
        </Box>

        <Grid container spacing={4}>
          {capabilities.map((capability, index) => (
            <Grid key={index} size={{ xs: 12, md: 6, lg: 4 }}>
              <Card
                sx={{
                  height: '100%',
                  borderRadius: 3,
                  background: 'white',
                  boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
                  transition: 'all 0.3s ease',
                  border: '1px solid rgba(0, 0, 0, 0.05)',
                  '&:hover': {
                    transform: 'translateY(-4px)',
                    boxShadow: '0 12px 40px rgba(0, 0, 0, 0.12)',
                    border: '1px solid rgba(102, 126, 234, 0.2)',
                  },
                }}
              >
                <CardContent sx={{ p: 4, height: '100%', display: 'flex', flexDirection: 'column' }}>
                  <Box sx={{ textAlign: 'center', mb: 3 }}>
                    {capability.icon}
                  </Box>
                  
                  <Typography
                    variant="h6"
                    sx={{
                      fontWeight: 600,
                      color: '#1a202c',
                      mb: 2,
                      textAlign: 'center',
                      fontSize: '1.1rem',
                    }}
                  >
                    {capability.title}
                  </Typography>
                  
                  <Typography
                    variant="body2"
                    sx={{
                      color: '#4a5568',
                      lineHeight: 1.6,
                      textAlign: 'center',
                      flex: 1,
                    }}
                  >
                    {capability.description}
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
