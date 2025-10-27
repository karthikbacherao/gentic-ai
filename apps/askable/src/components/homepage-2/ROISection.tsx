'use client';

import React from 'react';
import {
  Box,
  Container,
  Typography,
  Card,
  CardContent,
  Stack,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import { styled } from '@mui/material/styles';

const ROIContainer = styled(Box)(({ theme }) => ({
  padding: '80px 0',
  background: 'linear-gradient(180deg, #f8fafc 0%, #ffffff 100%)',
  position: 'relative',
  '&::before': {
    content: '""',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: `
      radial-gradient(circle at 10% 20%, rgba(79, 70, 229, 0.05) 0%, transparent 50%),
      radial-gradient(circle at 90% 80%, rgba(236, 72, 153, 0.05) 0%, transparent 50%)
    `,
    pointerEvents: 'none',
  },
}));

const StatCard = styled(Card)(({ theme }) => ({
  height: '100%',
  borderRadius: '20px',
  background: 'rgba(255, 255, 255, 0.8)',
  backdropFilter: 'blur(10px)',
  border: '1px solid rgba(255, 255, 255, 0.2)',
  boxShadow: '0 10px 30px rgba(0, 0, 0, 0.1)',
  transition: 'all 0.3s ease',
  '&:hover': {
    transform: 'translateY(-5px)',
    boxShadow: '0 20px 40px rgba(0, 0, 0, 0.15)',
  },
}));

const StatNumber = styled(Typography)(({ theme }) => ({
  fontSize: '4rem',
  fontWeight: 800,
  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  backgroundClip: 'text',
  WebkitBackgroundClip: 'text',
  WebkitTextFillColor: 'transparent',
  lineHeight: 1,
  marginBottom: '16px',
}));

const StatIcon = styled(Box)(({ theme }) => ({
  width: '80px',
  height: '80px',
  borderRadius: '20px',
  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  marginBottom: '24px',
  boxShadow: '0 8px 25px rgba(102, 126, 234, 0.3)',
}));

const statsData = [
  {
    icon: '📈',
    number: '40%',
    title: 'Increase Sales Conversions by up to 40%',
    description: 'Voice-guided selling creates a personal, consultative experience. Askable helps customers find the right products and answers complex questions in real-time, boosting purchase confidence and lifting conversion rates by an average of 40%.',
  },
  {
    icon: '💰',
    number: '50%',
    title: 'Reduce Support Costs by up to 50%',
    description: 'Deflect up to 50% of inbound calls from expensive call centers. Askable provides instant, spoken resolutions for common queries, freeing your human agents to handle only the most critical issues.',
  },
  {
    icon: '🎯',
    number: '85%',
    title: 'Boost User Engagement by 85%',
    description: 'Voice is inherently more engaging than text. By allowing users to simply speak their questions, Askable creates a faster, more natural, and accessible user experience, leading to an 85% higher engagement rate compared to traditional web chat.',
  },
];

export const ROISection: React.FC = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  return (
    <ROIContainer>
      <Container maxWidth="lg">
        <Stack spacing={6} alignItems="center">
          {/* Section Header */}
          <Stack spacing={3} alignItems="center" textAlign="center">
            <Typography
              variant={isMobile ? 'h3' : 'h2'}
              fontWeight={700}
              sx={{
                color: '#1a202c',
                maxWidth: 800,
                lineHeight: 1.2,
              }}
            >
              Drive Tangible Results Through Intelligent Conversation
            </Typography>
            <Typography
              variant="h6"
              sx={{
                color: '#64748b',
                maxWidth: 600,
                fontWeight: 400,
                lineHeight: 1.6,
              }}
            >
              Transform your website into a revenue-generating conversation engine
            </Typography>
          </Stack>

          {/* Statistics Grid */}
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={4}
            sx={{ width: '100%' }}
          >
            {statsData.map((stat, index) => (
              <Box key={index} sx={{ flex: 1 }}>
                <StatCard>
                  <CardContent sx={{ p: 4, height: '100%' }}>
                    <Stack spacing={3} alignItems="center" textAlign="center">
                      <StatIcon>
                        <Typography
                          variant="h3"
                          sx={{
                            color: 'white',
                            fontSize: '2rem',
                          }}
                        >
                          {stat.icon}
                        </Typography>
                      </StatIcon>
                      
                      <StatNumber>
                        {stat.number}
                      </StatNumber>
                      
                      <Typography
                        variant="h5"
                        fontWeight={600}
                        sx={{
                          color: '#1a202c',
                          lineHeight: 1.3,
                        }}
                      >
                        {stat.title}
                      </Typography>
                      
                      <Typography
                        variant="body1"
                        sx={{
                          color: '#64748b',
                          lineHeight: 1.6,
                          fontSize: '1.1rem',
                        }}
                      >
                        {stat.description}
                      </Typography>
                    </Stack>
                  </CardContent>
                </StatCard>
              </Box>
            ))}
          </Stack>
        </Stack>
      </Container>
    </ROIContainer>
  );
};

export default ROISection;
