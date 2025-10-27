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

const FeaturesContainer = styled(Box)(({ theme }) => ({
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
      radial-gradient(circle at 20% 30%, rgba(124, 58, 237, 0.05) 0%, transparent 50%),
      radial-gradient(circle at 80% 70%, rgba(236, 72, 153, 0.05) 0%, transparent 50%)
    `,
    pointerEvents: 'none',
  },
}));

const FeatureCard = styled(Card)(({ theme }) => ({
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

const FeatureIcon = styled(Box)(({ theme }) => ({
  width: '70px',
  height: '70px',
  borderRadius: '18px',
  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  marginBottom: '24px',
  boxShadow: '0 8px 25px rgba(102, 126, 234, 0.3)',
}));

const featuresData = [
  {
    icon: '🧠',
    title: 'Natural Language Understanding (NLU)',
    description: 'Our AI goes beyond keywords to understand complex questions, context, and user intent, ensuring every answer is accurate and relevant.',
  },
  {
    icon: '🌍',
    title: 'Multi-Lingual Voice Synthesis',
    description: 'Engage a global audience. Askable can converse fluently in over 20 languages with a variety of natural, human-sounding voices.',
  },
  {
    icon: '🎤',
    title: 'Voice-Powered Actions',
    description: 'Empower users to do more than just ask. With Askable, customers can say "Add this to my cart," "Book a demo," or "Navigate to the pricing page" for a truly hands-free experience.',
  },
  {
    icon: '🤝',
    title: 'Seamless Human Handoff',
    description: 'When a human touch is needed, Askable can intelligently escalate the conversation to a live agent via a phone call or chat without losing context.',
  },
  {
    icon: '⚡',
    title: 'Instant Knowledge Sync',
    description: 'Securely connect Askable to your knowledge base, product catalog, and FAQs. It learns your business instantly and provides answers sourced directly from your own data.',
  },
  {
    icon: '📊',
    title: 'Conversation Analytics',
    description: 'Gain deep insights from what your customers are asking. Understand their needs, identify friction points, and discover new opportunities to improve your business.',
  },
];

export const FeaturesSection: React.FC = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  return (
    <FeaturesContainer>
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
              The Most Advanced Voice AI for Your Website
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
              An intelligent assistant, not just a speaker
            </Typography>
          </Stack>

          {/* Features Grid */}
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={4}
            sx={{ width: '100%', flexWrap: 'wrap' }}
          >
            {featuresData.map((feature, index) => (
              <Box key={index} sx={{ flex: '1 1 45%', minWidth: 300 }}>
                <FeatureCard>
                  <CardContent sx={{ p: 4, height: '100%' }}>
                    <Stack spacing={3}>
                      <FeatureIcon>
                        <Typography
                          variant="h4"
                          sx={{
                            color: 'white',
                            fontSize: '1.8rem',
                          }}
                        >
                          {feature.icon}
                        </Typography>
                      </FeatureIcon>
                      
                      <Typography
                        variant="h5"
                        fontWeight={600}
                        sx={{
                          color: '#1a202c',
                          lineHeight: 1.3,
                        }}
                      >
                        {feature.title}
                      </Typography>
                      
                      <Typography
                        variant="body1"
                        sx={{
                          color: '#64748b',
                          lineHeight: 1.6,
                          fontSize: '1.1rem',
                        }}
                      >
                        {feature.description}
                      </Typography>
                    </Stack>
                  </CardContent>
                </FeatureCard>
              </Box>
            ))}
          </Stack>
        </Stack>
      </Container>
    </FeaturesContainer>
  );
};

export default FeaturesSection;
