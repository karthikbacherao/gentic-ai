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
  CheckCircle,
} from '@mui/icons-material';

export default function ROISection() {
  const theme = useTheme();

  const roiPoints = [
    {
      title: 'Cut Costly Returns',
      description: 'Reduce size-related returns in fashion by 10-15%.',
    },
    {
      title: 'Increase High-Ticket Sales',
      description: 'Lift conversion on electronics by 25% with 24/7 expert support.',
    },
    {
      title: 'Boost Average Order Value',
      description: 'Increase AOV in D2C by 15-20% through intelligent cross-sells.',
    },
    {
      title: 'Slash Support Costs',
      description: 'Deflect up to 70% of routine WISMO/returns queries, saving over $6.60 per interaction compared to a human agent.',
    },
    {
      title: 'Lower Abandonment',
      description: 'Reduce cart abandonment from policy/cost friction by 8-12% with instant, on-page answers.',
    },
  ];

  return (
    <Box
      sx={{
        py: { xs: 8, md: 12 },
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        position: 'relative',
        '&::before': {
          content: '""',
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'radial-gradient(circle at 20% 80%, rgba(255, 255, 255, 0.1) 0%, transparent 50%), radial-gradient(circle at 80% 20%, rgba(255, 255, 255, 0.1) 0%, transparent 50%)',
          pointerEvents: 'none',
        },
      }}
    >
      <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 1 }}>
        <Box sx={{ textAlign: 'center', mb: 8 }}>
          <Typography
            variant="h2"
            sx={{
              fontSize: { xs: '2rem', md: '3rem' },
              fontWeight: 700,
              color: 'white',
              mb: 3,
            }}
          >
            📊 The ROI Case for Your CFO
          </Typography>
          <Typography
            variant="h6"
            sx={{
              color: 'rgba(255, 255, 255, 0.9)',
              maxWidth: 800,
              mx: 'auto',
              lineHeight: 1.6,
              mb: 2,
            }}
          >
            Askable isn't a cost center; it's a revenue engine. The data from E-commerce leaders is clear.
          </Typography>
        </Box>

        <Grid container spacing={4}>
          {roiPoints.map((point, index) => (
            <Grid key={index} size={{ xs: 12, md: 6 }}>
              <Card
                sx={{
                  height: '100%',
                  borderRadius: 3,
                  background: 'rgba(255, 255, 255, 0.95)',
                  backdropFilter: 'blur(10px)',
                  boxShadow: '0 10px 40px rgba(0, 0, 0, 0.1)',
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    transform: 'translateY(-8px)',
                    boxShadow: '0 20px 60px rgba(0, 0, 0, 0.15)',
                  },
                }}
              >
                <CardContent sx={{ p: 4, height: '100%', display: 'flex', alignItems: 'flex-start', gap: 2 }}>
                  <CheckCircle sx={{ fontSize: '2rem', color: '#4CAF50', flexShrink: 0, mt: 0.5 }} />
                  <Box>
                    <Typography
                      variant="h6"
                      sx={{
                        fontWeight: 600,
                        color: '#1a202c',
                        mb: 1,
                      }}
                    >
                      {point.title}
                    </Typography>
                    <Typography
                      variant="body1"
                      sx={{
                        color: '#4a5568',
                        lineHeight: 1.6,
                      }}
                    >
                      {point.description}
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

