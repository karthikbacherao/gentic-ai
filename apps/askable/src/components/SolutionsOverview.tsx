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
  SupportAgent,
  Quiz,
  TrendingUp,
} from '@mui/icons-material';

export default function SolutionsOverview() {
  const theme = useTheme();

  const solutions = [
    {
      icon: <SupportAgent sx={{ fontSize: '3rem', color: '#667eea' }} />,
      title: 'Customer Support',
      description: 'Provide instant, intelligent responses to customer inquiries 24/7. Reduce support tickets and improve customer satisfaction with AI that understands your business context.',
      benefits: [
        '24/7 availability',
        'Instant response time',
        'Reduced support costs',
        'Improved customer satisfaction'
      ]
    },
    {
      icon: <Quiz sx={{ fontSize: '3rem', color: '#764ba2' }} />,
      title: 'FAQ Automation',
      description: 'Transform your static FAQ pages into dynamic, conversational experiences. Your AI learns from your content and provides personalized answers to common questions.',
      benefits: [
        'Dynamic content delivery',
        'Personalized responses',
        'Reduced bounce rates',
        'Better user engagement'
      ]
    },
    {
      icon: <TrendingUp sx={{ fontSize: '3rem', color: '#FF6B6B' }} />,
      title: 'Sales Enablement',
      description: 'Convert website visitors into leads and customers with intelligent conversations. Guide prospects through your sales funnel with personalized recommendations.',
      benefits: [
        'Higher conversion rates',
        'Lead generation',
        'Personalized recommendations',
        'Sales funnel optimization'
      ]
    }
  ];

  return (
    <Box
      id="solutions"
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
            Three Powerful Solutions for Your Business
          </Typography>
          <Typography
            variant="h6"
            sx={{
              color: '#4a5568',
              maxWidth: 600,
              mx: 'auto',
              lineHeight: 1.6,
            }}
          >
            Askable isn't just another chatbot. It's an intelligent voice AI platform 
            designed to solve real business challenges across three key areas.
          </Typography>
        </Box>

        <Grid container spacing={4}>
          {solutions.map((solution, index) => (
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
                <CardContent sx={{ p: 4, height: '100%', display: 'flex', flexDirection: 'column' }}>
                  <Box sx={{ textAlign: 'center', mb: 3 }}>
                    {solution.icon}
                  </Box>
                  
                  <Typography
                    variant="h5"
                    sx={{
                      fontWeight: 600,
                      color: '#1a202c',
                      mb: 2,
                      textAlign: 'center',
                    }}
                  >
                    {solution.title}
                  </Typography>
                  
                  <Typography
                    variant="body1"
                    sx={{
                      color: '#4a5568',
                      mb: 3,
                      lineHeight: 1.6,
                      flex: 1,
                    }}
                  >
                    {solution.description}
                  </Typography>

                  <Box sx={{ mt: 'auto' }}>
                    <Typography
                      variant="subtitle2"
                      sx={{
                        fontWeight: 600,
                        color: '#667eea',
                        mb: 2,
                      }}
                    >
                      Key Benefits:
                    </Typography>
                    <Box component="ul" sx={{ pl: 2, m: 0 }}>
                      {solution.benefits.map((benefit, benefitIndex) => (
                        <Typography
                          key={benefitIndex}
                          component="li"
                          variant="body2"
                          sx={{
                            color: '#4a5568',
                            mb: 0.5,
                          }}
                        >
                          {benefit}
                        </Typography>
                      ))}
                    </Box>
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
