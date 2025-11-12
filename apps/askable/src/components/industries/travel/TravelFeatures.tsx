'use client';

import React from 'react';
import {
  Box,
  Container,
  Typography,
  Grid,
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableRow,
  Paper,
  useTheme,
} from '@mui/material';
import {
  MenuBook,
  Psychology,
  Translate,
  Analytics,
  Email,
} from '@mui/icons-material';

export default function TravelFeatures() {
  const theme = useTheme();

  const features = [
    {
      icon: <MenuBook sx={{ fontSize: '2.5rem', color: '#667eea' }} />,
      title: 'Knowledgeable Answering Engine',
      description: 'Instantly learns your complex cancellation policies, baggage fee structures, and blackout dates. It gives accurate, compliant answers, reducing your legal and financial risk.',
    },
    {
      icon: <Psychology sx={{ fontSize: '2.5rem', color: '#764ba2' }} />,
      title: 'Advanced NLU',
      description: 'Understands traveler intent, not just keywords. It knows the difference between "I want to book a flight" and "I want to change a flight," and handles the query correctly the first time.',
    },
    {
      icon: <Translate sx={{ fontSize: '2.5rem', color: '#FF6B6B' }} />,
      title: 'Multilingual Voice Support',
      description: 'Serves the explosive growth of global travel (like India\'s 100M projected outbound trips). Builds trust by speaking to customers in their native language during high-stakes financial transactions.',
    },
    {
      icon: <Analytics sx={{ fontSize: '2.5rem', color: '#4CAF50' }} />,
      title: 'Detailed Analytics Dashboard',
      description: 'Provides CXO-level insights. Moves beyond "exit rates" to show you why travelers are leaving. Pinpoint exact friction points (e.g., "visa requirement confusion") and fix them.',
    },
    {
      icon: <Email sx={{ fontSize: '2.5rem', color: '#FF9800' }} />,
      title: 'Voice-Based Data Collection',
      description: 'Securely and accurately captures traveler details (names, dates, contact info) through conversation, streamlining the booking and lead qualification process.',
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
            Features Built for Travel Industry Leaders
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
            Askable's enterprise-grade platform is designed to handle the specific demands of the travel market.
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
                      flex: 1,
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

