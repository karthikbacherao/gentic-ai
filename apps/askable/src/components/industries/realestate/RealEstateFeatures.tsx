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
  MenuBook,
  Email,
  Psychology,
  Analytics,
} from '@mui/icons-material';

export default function RealEstateFeatures() {
  const theme = useTheme();

  const features = [
    {
      icon: <MenuBook sx={{ fontSize: '2.5rem', color: '#667eea' }} />,
      title: 'Document Champion (Lease T&Cs)',
      description: 'Beyond simple FAQs. It instantly extracts, clarifies, and cross-references key clauses from your complex commercial lease and sales agreements for prospects.',
      industryLingo: 'Compliance Assurance',
    },
    {
      icon: <Email sx={{ fontSize: '2.5rem', color: '#764ba2' }} />,
      title: 'Voice-Based Data Collection & Lead Scoring',
      description: 'Automatically captures names, emails, and phone numbers via voice conversation, while scoring lead intent and budget.',
      industryLingo: 'Accelerated Vetting Pipeline',
    },
    {
      icon: <Psychology sx={{ fontSize: '2.5rem', color: '#FF6B6B' }} />,
      title: 'Advanced NLU (Natural Language Understanding)',
      description: 'Comprehends complex real estate jargon and sentiment, such as distinguishing between \'Carpet Area,\' \'Built-up Area,\' and \'Super Built-up Area\' to reduce customer confusion and legal risk.',
      industryLingo: 'Transaction Clarity',
    },
    {
      icon: <Analytics sx={{ fontSize: '2.5rem', color: '#4CAF50' }} />,
      title: 'Detailed Analytics & ROI Dashboard',
      description: 'Tracks specific conversations, common pain points, and lead handover quality, allowing you to measure the reduction in CPL and CEC.',
      industryLingo: 'Cost Optimization Tracking',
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
            🌟 Enterprise-Grade Features for High-Value Sales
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
            Features built to manage the complexity and risk inherent in real estate.
          </Typography>
        </Box>

        <Grid container spacing={4}>
          {features.map((feature, index) => (
            <Grid key={index} size={{ xs: 12, md: 6 }}>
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
                    {feature.icon}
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
                    {feature.title}
                  </Typography>
                  
                  <Typography
                    variant="body2"
                    sx={{
                      color: '#4a5568',
                      lineHeight: 1.6,
                      textAlign: 'center',
                      mb: 2,
                      flex: 1,
                    }}
                  >
                    {feature.description}
                  </Typography>

                  <Box
                    sx={{
                      mt: 'auto',
                      p: 2,
                      borderRadius: 2,
                      background: 'rgba(102, 126, 234, 0.05)',
                      border: '1px solid rgba(102, 126, 234, 0.2)',
                      textAlign: 'center',
                    }}
                  >
                    <Typography
                      variant="body2"
                      sx={{
                        color: '#667eea',
                        fontWeight: 600,
                        fontSize: '0.875rem',
                      }}
                    >
                      Industry Lingo: {feature.industryLingo}
                    </Typography>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>
    </Box>
  );
}

