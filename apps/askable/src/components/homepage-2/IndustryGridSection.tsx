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

const IndustryGridContainer = styled(Box)(({ theme }) => ({
  padding: '80px 0',
  background: 'linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)',
  position: 'relative',
  '&::before': {
    content: '""',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: `
      radial-gradient(circle at 15% 25%, rgba(124, 58, 237, 0.05) 0%, transparent 50%),
      radial-gradient(circle at 85% 75%, rgba(236, 72, 153, 0.05) 0%, transparent 50%)
    `,
    pointerEvents: 'none',
  },
}));

const IndustryCard = styled(Card)(({ theme }) => ({
  height: '100%',
  borderRadius: '20px',
  background: 'rgba(255, 255, 255, 0.9)',
  backdropFilter: 'blur(10px)',
  border: '1px solid rgba(255, 255, 255, 0.2)',
  boxShadow: '0 10px 30px rgba(0, 0, 0, 0.08)',
  transition: 'all 0.3s ease',
  '&:hover': {
    transform: 'translateY(-8px)',
    boxShadow: '0 25px 50px rgba(0, 0, 0, 0.15)',
    border: '1px solid rgba(102, 126, 234, 0.2)',
  },
}));

const IndustryIcon = styled(Box)(({ theme }) => ({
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

const industryData = [
  {
    icon: '🛒',
    title: 'E-commerce & Retail',
    subtitle: 'Turn Browsers into Buyers',
    description: 'In e-commerce, hesitation costs sales. Askable acts as a virtual shopping assistant on every page, providing the confidence customers need to click "buy."',
    features: [
      'Guided Shopping: Help customers find the perfect product by asking, "Are you looking for something casual or formal?"',
      'Instant Logistics Answers: Immediately respond to spoken questions about sizing, shipping policies, and return processes, reducing friction.',
      'Reduce Cart Abandonment: Proactively address last-minute concerns at checkout, providing reassurance and boosting conversion rates.',
    ],
  },
  {
    icon: '💻',
    title: 'SaaS & Technology',
    subtitle: 'Shorten Your Sales Cycle & Onboard Faster',
    description: 'For complex software products, clarity is key. Askable serves as an on-demand expert, qualifying leads and educating users effortlessly.',
    features: [
      'Intelligent Lead Qualification: Automatically qualify visitors by asking about their company size and needs, then route them to the appropriate sales team or demo booking page.',
      'On-Demand Feature Explanations: Answer detailed questions like, "How does your API integration work?" or "What\'s the difference between the Pro and Enterprise plans?"',
      'Streamlined User Onboarding: Guide new users through your platform with voice prompts, helping them discover value and reducing initial support tickets.',
    ],
  },
  {
    icon: '🏠',
    title: 'Real Estate',
    subtitle: 'Qualify Leads and Book Viewings, 24/7',
    description: 'Don\'t let a potential lead go unanswered. Askable works around the clock to engage every visitor, capture their interest, and schedule next steps.',
    features: [
      '24/7 Lead Capture: Engage visitors at any hour, asking qualifying questions about their budget, desired location, and timeline.',
      'Automated Viewing Scheduler: Allow interested buyers to book a property viewing directly through simple voice commands, syncing with your calendar automatically.',
      'Instant Property Details: Provide immediate, spoken answers to specific questions about any listing, from square footage to school districts, keeping buyers engaged on your site.',
    ],
  },
];

export const IndustryGridSection: React.FC = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  return (
    <IndustryGridContainer>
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
              Powerful Voice AI Solutions Across Industries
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
              A voice for every industry
            </Typography>
          </Stack>

          {/* Industry Grid */}
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={4}
            sx={{ width: '100%' }}
          >
            {industryData.map((industry, index) => (
              <Box key={index} sx={{ flex: 1 }}>
                <IndustryCard>
                  <CardContent sx={{ p: 4, height: '100%' }}>
                    <Stack spacing={3}>
                      <Stack spacing={2} alignItems="center" textAlign="center">
                        <IndustryIcon>
                          <Typography
                            variant="h3"
                            sx={{
                              color: 'white',
                              fontSize: '2rem',
                            }}
                          >
                            {industry.icon}
                          </Typography>
                        </IndustryIcon>
                        
                        <Typography
                          variant="h5"
                          fontWeight={700}
                          sx={{
                            color: '#1a202c',
                            lineHeight: 1.2,
                          }}
                        >
                          {industry.title}
                        </Typography>
                        
                        <Typography
                          variant="h6"
                          fontWeight={600}
                          sx={{
                            color: '#667eea',
                            lineHeight: 1.3,
                          }}
                        >
                          {industry.subtitle}
                        </Typography>
                      </Stack>
                      
                      <Typography
                        variant="body1"
                        sx={{
                          color: '#64748b',
                          lineHeight: 1.6,
                          fontSize: '1.1rem',
                        }}
                      >
                        {industry.description}
                      </Typography>
                      
                      <Stack spacing={2}>
                        {industry.features.map((feature, featureIndex) => (
                          <Typography
                            key={featureIndex}
                            variant="body2"
                            sx={{
                              color: '#475569',
                              lineHeight: 1.5,
                              fontSize: '0.95rem',
                              paddingLeft: 2,
                              position: 'relative',
                              '&::before': {
                                content: '"•"',
                                position: 'absolute',
                                left: 0,
                                color: '#667eea',
                                fontWeight: 'bold',
                              },
                            }}
                          >
                            {feature}
                          </Typography>
                        ))}
                      </Stack>
                    </Stack>
                  </CardContent>
                </IndustryCard>
              </Box>
            ))}
          </Stack>
        </Stack>
      </Container>
    </IndustryGridContainer>
  );
};

export default IndustryGridSection;
