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
  MenuBook,
  Email,
  Security,
} from '@mui/icons-material';

export default function BFSIFeatures() {
  const theme = useTheme();

  const features = [
    {
      icon: <Psychology sx={{ fontSize: '2.5rem', color: '#667eea' }} />,
      title: 'Compliance-Aware NLU',
      description: 'Go beyond simple keywords. Our Advanced NLU (Natural Language Understanding) comprehends intent and sentiment for high-risk interactions (e.g., policy cancellation, financial distress). Ensures all policy and regulatory responses are vetted and suitable for the client.',
      useCase: 'Industry Lingo Use Case: "What is the current APR on my rewards card?" or "Explain my policy\'s deductible vs. premium in simple terms."',
    },
    {
      icon: <MenuBook sx={{ fontSize: '2.5rem', color: '#764ba2' }} />,
      title: 'Knowledgeable Answering Engine',
      description: 'Instantly translates complex policy and product jargon into plain, instant language. Critical for reducing non-critical pre-claim informational calls in Insurance.',
      useCase: 'Industry Lingo Use Case: "What is the difference between a term deposit and a fixed deposit?" or "Explain my policy\'s coverage limits in simple terms."',
    },
    {
      icon: <Email sx={{ fontSize: '2.5rem', color: '#FF6B6B' }} />,
      title: 'Voice-Based Data Collection',
      description: 'Securely capture essential customer data (emails, phone numbers, application details) directly through the voice channel, reducing friction during lead forms and application stages.',
      useCase: 'Industry Lingo Use Case: "Start my pre-approval for a new home loan" with guided data entry.',
    },
    {
      icon: <Security sx={{ fontSize: '2.5rem', color: '#4CAF50' }} />,
      title: 'Product Knowledge Base',
      description: 'Ensures a deep, unified understanding of every product, from term deposits to complex whole life insurance policies, delivering accurate, up-to-date information that drives 5.7x more revenue by enabling advisory quality.',
      useCase: 'Industry Lingo Use Case: "What is the current APR on my rewards card?" or "What are the benefits of a whole life insurance policy versus term life?"',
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
            ⚙️ Detailed Features: Intelligence Built for Compliance and Trust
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
            Askable is built on enterprise-grade technology focused on security, compliance, and deep financial understanding.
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
                      mb: feature.useCase ? 2 : 0,
                      flex: 1,
                    }}
                  >
                    {feature.description}
                  </Typography>

                  {feature.useCase && (
                    <Box
                      sx={{
                        mt: 2,
                        p: 2,
                        borderRadius: 2,
                        background: 'rgba(102, 126, 234, 0.05)',
                        border: '1px solid rgba(102, 126, 234, 0.2)',
                      }}
                    >
                      <Typography
                        variant="body2"
                        sx={{
                          color: '#667eea',
                          fontWeight: 600,
                          mb: 0.5,
                          fontSize: '0.875rem',
                        }}
                      >
                        Industry Lingo Use Case:
                      </Typography>
                      <Typography
                        variant="body2"
                        sx={{
                          color: '#4a5568',
                          lineHeight: 1.6,
                          fontSize: '0.875rem',
                          fontStyle: 'italic',
                        }}
                      >
                        {feature.useCase.replace('Industry Lingo Use Case: ', '')}
                      </Typography>
                    </Box>
                  )}
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>
    </Box>
  );
}

