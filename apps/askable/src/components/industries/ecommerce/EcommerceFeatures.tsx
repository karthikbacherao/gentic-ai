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
  Translate,
  Email,
  Analytics,
} from '@mui/icons-material';

export default function EcommerceFeatures() {
  const theme = useTheme();

  const features = [
    {
      icon: <Psychology sx={{ fontSize: '2.5rem', color: '#667eea' }} />,
      title: 'Advanced NLU & Sentiment Analysis',
      whatItIs: 'Understands complex intent, context, and user frustration.',
      whatItMeans: 'It\'s an Expert Sales Consultant that knows why a customer is asking a question, not just what they said. It knows a "warm jacket for New York" means a specific insulation rating.',
    },
    {
      icon: <MenuBook sx={{ fontSize: '2.5rem', color: '#764ba2' }} />,
      title: 'Product Knowledge Base',
      whatItIs: 'An AI engine that learns your entire SKU catalog.',
      whatItMeans: 'It\'s your "Document Champion." It has read every manual and spec sheet, so it can answer complex compatibility and configuration questions that stump new support agents.',
    },
    {
      icon: <Translate sx={{ fontSize: '2.5rem', color: '#FF6B6B' }} />,
      title: 'Multilingual Support',
      whatItIs: 'Speaks and understands dozens of languages.',
      whatItMeans: 'It\'s your Global Market Accelerator. Instantly launch in new regions and service vernacular-speaking customers in high-growth markets without hiring a new support team.',
    },
    {
      icon: <Email sx={{ fontSize: '2.5rem', color: '#4CAF50' }} />,
      title: 'Voice-Based Data Collection',
      whatItIs: 'Captures user info (email, phone) within a conversation.',
      whatItMeans: 'It\'s a High-Conversion Lead Magnet. Stop annoying users with pop-ups. Capture leads naturally at the moment of highest trust (e.g., "I can email you that 10% discount code. What\'s your email?").',
    },
    {
      icon: <Analytics sx={{ fontSize: '2.5rem', color: '#FF9800' }} />,
      title: 'Detailed Analytics',
      whatItIs: 'A dashboard of all conversation trends.',
      whatItMeans: 'It\'s your Live Customer Feedback Loop. See the top 10 questions your customers are asking. Are they confused about a new product? Is your shipping policy unclear? You get actionable data, not just tickets.',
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
            📈 Features That Build Your Bottom Line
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
            We translated standard AI features into E-commerce revenue drivers.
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
                  
                  <Box sx={{ mb: 2 }}>
                    <Typography
                      variant="subtitle2"
                      sx={{
                        fontWeight: 600,
                        color: '#667eea',
                        mb: 1,
                      }}
                    >
                      What it is:
                    </Typography>
                    <Typography
                      variant="body2"
                      sx={{
                        color: '#4a5568',
                        lineHeight: 1.6,
                        mb: 2,
                      }}
                    >
                      {feature.whatItIs}
                    </Typography>
                  </Box>

                  <Box sx={{ flex: 1 }}>
                    <Typography
                      variant="subtitle2"
                      sx={{
                        fontWeight: 600,
                        color: '#764ba2',
                        mb: 1,
                      }}
                    >
                      What it means for you:
                    </Typography>
                    <Typography
                      variant="body2"
                      sx={{
                        color: '#4a5568',
                        lineHeight: 1.6,
                      }}
                    >
                      {feature.whatItMeans}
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

