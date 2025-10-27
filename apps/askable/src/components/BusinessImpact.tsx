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
  TrendingUp,
  AttachMoney,
  People,
  Timer,
  CheckCircle,
  Star,
} from '@mui/icons-material';

export default function BusinessImpact() {
  const theme = useTheme();

  const metrics = [
    {
      icon: <TrendingUp sx={{ fontSize: '2.5rem', color: '#4CAF50' }} />,
      title: '40% Increase',
      subtitle: 'in Customer Engagement',
      description: 'Visitors spend more time on your site and interact more meaningfully with your content.',
    },
    {
      icon: <AttachMoney sx={{ fontSize: '2.5rem', color: '#FF9800' }} />,
      title: '25% Higher',
      subtitle: 'Conversion Rates',
      description: 'Turn more browsers into buyers with intelligent product answers and instant support.',
    },
    {
      icon: <People sx={{ fontSize: '2.5rem', color: '#2196F3' }} />,
      title: '60% Reduction',
      subtitle: 'in Support Tickets',
      description: 'Automate common inquiries and free up your team to focus on complex customer needs.',
    },
    {
      icon: <Timer sx={{ fontSize: '2.5rem', color: '#9C27B0' }} />,
      title: '90% Faster',
      subtitle: 'Response Time',
      description: 'Provide instant answers to customer questions, improving satisfaction and reducing bounce rates.',
    },
    {
      icon: <CheckCircle sx={{ fontSize: '2.5rem', color: '#667eea' }} />,
      title: '24/7 Availability',
      subtitle: 'Never Miss a Lead',
      description: 'Capture leads and provide support around the clock, even when your team is offline.',
    },
    {
      icon: <Star sx={{ fontSize: '2.5rem', color: '#FF6B6B' }} />,
      title: '85% Customer',
      subtitle: 'Satisfaction Score',
      description: 'Deliver personalized, accurate responses that exceed customer expectations consistently.',
    }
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
            Measurable Results & ROI
          </Typography>
          <Typography
            variant="h6"
            sx={{
              color: 'rgba(255, 255, 255, 0.9)',
              maxWidth: 800,
              mx: 'auto',
              lineHeight: 1.6,
            }}
          >
            Join now and transform your customer experience 
            and achieve significant growth with Askable's intelligent voice AI.
          </Typography>
        </Box>

        <Grid container spacing={4}>
          {metrics.map((metric, index) => (
            <Grid key={index} size={{ xs: 12, md: 6, lg: 4 }}>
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
                <CardContent sx={{ p: 4, height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
                  <Box sx={{ mb: 3 }}>
                    {metric.icon}
                  </Box>
                  
                  <Typography
                    variant="h4"
                    sx={{
                      fontWeight: 700,
                      color: '#1a202c',
                      mb: 1,
                    }}
                  >
                    {metric.title}
                  </Typography>
                  
                  <Typography
                    variant="h6"
                    sx={{
                      color: '#667eea',
                      mb: 3,
                      fontWeight: 500,
                    }}
                  >
                    {metric.subtitle}
                  </Typography>
                  
                  <Typography
                    variant="body2"
                    sx={{
                      color: '#4a5568',
                      lineHeight: 1.6,
                    }}
                  >
                    {metric.description}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>

        <Box sx={{ textAlign: 'center', mt: 8 }}>
          <Typography
            variant="h5"
            sx={{
              color: 'white',
              fontWeight: 600,
              mb: 2,
            }}
          >
            Ready to see these results for your business?
          </Typography>
          <Typography
            variant="body1"
            sx={{
              color: 'rgba(255, 255, 255, 0.8)',
              mb: 4,
            }}
          >
            Join our waitlist and be among the first to experience the future of customer engagement.
          </Typography>
        </Box>
      </Container>
    </Box>
  );
}
