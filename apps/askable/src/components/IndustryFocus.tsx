'use client';

import React from 'react';
import {
  Box,
  Container,
  Typography,
  Grid,
  Card,
  CardContent,
  Button,
  useTheme,
} from '@mui/material';
import {
  AccountBalance,
  ShoppingCart,
  Flight,
  Home,
  ArrowForward,
} from '@mui/icons-material';

export default function IndustryFocus() {
  const theme = useTheme();

  const scrollToUseCases = () => {
    const element = document.getElementById('use-cases');
    if (element) {
      element.scrollIntoView({ 
        behavior: 'smooth',
        block: 'start'
      });
    }
  };

  const industries = [
    {
      icon: <AccountBalance sx={{ fontSize: '3rem', color: '#667eea' }} />,
      title: 'BFSI',
      subtitle: 'Banking, Financial Services & Insurance',
      description: 'Enhance customer service, automate compliance queries, and provide instant financial guidance. Reduce call center costs while improving customer trust and satisfaction.',
      features: [
        'Compliance-aware responses',
        'Secure financial guidance',
        '24/7 customer support',
        'Reduced operational costs'
      ]
    },
    {
      icon: <ShoppingCart sx={{ fontSize: '3rem', color: '#764ba2' }} />,
      title: 'E-commerce',
      subtitle: 'Online Retail & Marketplaces',
      description: 'Boost sales with intelligent product recommendations, instant order support, and personalized shopping assistance. Convert browsers into buyers with conversational commerce.',
      features: [
        'Product Details QnA',
        'Order tracking support',
        'Personalized shopping',
        'Cart abandonment recovery'
      ]
    },
    {
      icon: <Flight sx={{ fontSize: '3rem', color: '#FF6B6B' }} />,
      title: 'Travel & Tourism',
      subtitle: 'Hospitality & Travel Services',
      description: 'Provide instant travel assistance, booking support, and destination information. Enhance guest experience with multilingual support and real-time travel updates.',
      features: [
        'Booking assistance',
        'Travel recommendations',
        'Multilingual support',
        'Real-time updates'
      ]
    },
    {
      icon: <Home sx={{ fontSize: '3rem', color: '#4CAF50' }} />,
      title: 'Real Estate',
      subtitle: 'Property & Real Estate Services',
      description: 'Qualify leads, provide property information, and schedule viewings automatically. Transform website visitors into qualified prospects with intelligent property guidance.',
      features: [
        'Lead qualification',
        'Property information',
        'Viewing scheduling',
        'Market insights'
      ]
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
          background: 'radial-gradient(circle at 30% 20%, rgba(255, 255, 255, 0.1) 0%, transparent 50%), radial-gradient(circle at 70% 80%, rgba(255, 255, 255, 0.1) 0%, transparent 50%)',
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
            Built for Industry Leaders
          </Typography>
          <Typography
            variant="h6"
            sx={{
              color: 'rgba(255, 255, 255, 0.9)',
              maxWidth: 700,
              mx: 'auto',
              lineHeight: 1.6,
            }}
          >
            Askable is designed with industry-specific intelligence to deliver 
            relevant, compliant, and effective solutions across key verticals.
          </Typography>
        </Box>

        <Grid container spacing={4}>
          {industries.map((industry, index) => (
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
                <CardContent sx={{ p: 4, height: '100%', display: 'flex', flexDirection: 'column' }}>
                  <Box sx={{ textAlign: 'center', mb: 3 }}>
                    {industry.icon}
                  </Box>
                  
                  <Typography
                    variant="h5"
                    sx={{
                      fontWeight: 700,
                      color: '#1a202c',
                      mb: 1,
                      textAlign: 'center',
                    }}
                  >
                    {industry.title}
                  </Typography>
                  
                  <Typography
                    variant="subtitle1"
                    sx={{
                      color: '#667eea',
                      mb: 3,
                      textAlign: 'center',
                      fontWeight: 500,
                    }}
                  >
                    {industry.subtitle}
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
                    {industry.description}
                  </Typography>

                  <Box sx={{ mb: 3 }}>
                    <Typography
                      variant="subtitle2"
                      sx={{
                        fontWeight: 600,
                        color: '#667eea',
                        mb: 2,
                      }}
                    >
                      Key Features:
                    </Typography>
                    <Box component="ul" sx={{ pl: 2, m: 0 }}>
                      {industry.features.map((feature, featureIndex) => (
                        <Typography
                          key={featureIndex}
                          component="li"
                          variant="body2"
                          sx={{
                            color: '#4a5568',
                            mb: 0.5,
                          }}
                        >
                          {feature}
                        </Typography>
                      ))}
                    </Box>
                  </Box>

                  <Button
                    variant="contained"
                    endIcon={<ArrowForward />}
                    onClick={scrollToUseCases}
                    sx={{
                      background: 'linear-gradient(45deg, #667eea, #764ba2)',
                      color: 'white',
                      borderRadius: 2,
                      px: 3,
                      py: 1,
                      fontWeight: 600,
                      '&:hover': {
                        background: 'linear-gradient(45deg, #5a67d8, #6b46c1)',
                        transform: 'translateY(-2px)',
                      },
                      transition: 'all 0.3s ease',
                    }}
                  >
                    Learn More
                  </Button>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>
    </Box>
  );
}
