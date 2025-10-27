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
  useMediaQuery,
} from '@mui/material';
import {
  PersonAdd,
  SupportAgent,
  HelpOutline,
  Description,
  ShoppingCart,
  Assistant,
} from '@mui/icons-material';

export default function UseCases() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const useCases = [
    {
      icon: <PersonAdd sx={{ fontSize: '2.5rem', color: '#8B5CF6' }} />,
      title: 'Lead Form',
      description: 'Capture leads automatically through intelligent conversations',
    },
    {
      icon: <SupportAgent sx={{ fontSize: '2.5rem', color: '#3B82F6' }} />,
      title: 'Customer Service', 
      description: 'Instant knowledgeable answers by AI that understands your business',
    },
    {
      icon: <HelpOutline sx={{ fontSize: '2.5rem', color: '#6366F1' }} />,
      title: 'FAQs',
      description: 'Instant answers to frequently asked questions with context awareness',
    },
    {
      icon: <Description sx={{ fontSize: '2.5rem', color: '#8B5CF6' }} />,
      title: 'Document Champion',
      description: 'Intelligent document processing and knowledge extraction',
    },
    {
      icon: <ShoppingCart sx={{ fontSize: '2.5rem', color: '#3B82F6' }} />,
      title: 'Product Detailing',
      description: 'Boost conversions with timely, detailed product information when customers need it most',
    },
    {
      icon: <Assistant sx={{ fontSize: '2.5rem', color: '#6366F1' }} />,
      title: 'Sales Assistance',
      description: 'AI-powered sales support and customer guidance',
    },
  ];

  return (
    <Box
      id="use-cases"
      sx={{
        py: { xs: 6, md: 8 },
        background: 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)',
        position: 'relative',
        overflow: 'hidden',
        '&::before': {
          content: '""',
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'radial-gradient(circle at 30% 20%, rgba(139, 92, 246, 0.05) 0%, transparent 50%), radial-gradient(circle at 70% 80%, rgba(59, 130, 246, 0.05) 0%, transparent 50%)',
          pointerEvents: 'none',
        },
      }}
    >
      <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 1 }}>
        <Box sx={{ textAlign: 'center', mb: 6 }}>
          <Typography
            variant="h2"
            sx={{
              fontSize: { xs: '2rem', sm: '2.5rem', md: '3rem' },
              fontWeight: 700,
              color: '#1a202c',
              mb: 2,
              background: 'linear-gradient(45deg, #8B5CF6, #3B82F6, #6366F1)',
              backgroundClip: 'text',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            Use Cases
          </Typography>
          <Typography
            variant="h5"
            sx={{
              color: '#4a5568',
              fontWeight: 400,
              maxWidth: 600,
              mx: 'auto',
              fontSize: { xs: '1rem', sm: '1.2rem', md: '1.4rem' },
            }}
          >
            Discover how Askable transforms your business across multiple touchpoints
          </Typography>
        </Box>

        <Grid container spacing={4}>
          {useCases.map((useCase, index) => (
            <Grid size={{ xs: 12, sm: 6, md: 4 }} key={index}>
              <Card
                sx={{
                  height: '100%',
                  borderRadius: 3,
                  boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
                  transition: 'all 0.3s ease',
                  border: '1px solid rgba(255, 255, 255, 0.8)',
                  background: 'rgba(255, 255, 255, 0.9)',
                  backdropFilter: 'blur(10px)',
                  '&:hover': {
                    transform: 'translateY(-8px)',
                    boxShadow: '0 12px 40px rgba(0, 0, 0, 0.15)',
                    border: '1px solid rgba(139, 92, 246, 0.2)',
                  },
                }}
              >
                <CardContent sx={{ p: 4, textAlign: 'center' }}>
                  <Box sx={{ mb: 3 }}>
                    {useCase.icon}
                  </Box>
                  <Typography
                    variant="h5"
                    sx={{
                      fontWeight: 600,
                      color: '#1a202c',
                      mb: 2,
                      fontSize: { xs: '1.1rem', sm: '1.3rem', md: '1.5rem' },
                    }}
                  >
                    {useCase.title}
                  </Typography>
                  <Typography
                    variant="body1"
                    sx={{
                      color: '#4a5568',
                      lineHeight: 1.6,
                      fontSize: { xs: '0.9rem', sm: '1rem', md: '1.1rem' },
                    }}
                  >
                    {useCase.description}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>

        <Box sx={{ textAlign: 'center', mt: 6 }}>
          <Typography
            variant="h6"
            sx={{
              color: '#4a5568',
              fontWeight: 500,
              fontSize: { xs: '1rem', sm: '1.1rem', md: '1.2rem' },
            }}
          >
            Ready to implement these use cases for your business?
          </Typography>
        </Box>
      </Container>
    </Box>
  );
}
