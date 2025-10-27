'use client';

import React, { useState } from 'react';
import {
  Box,
  Container,
  Typography,
  Tabs,
  Tab,
  Card,
  CardContent,
  Stack,
  Button,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import { styled } from '@mui/material/styles';

const SolutionsContainer = styled(Box)(({ theme }) => ({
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
      radial-gradient(circle at 30% 20%, rgba(79, 70, 229, 0.05) 0%, transparent 50%),
      radial-gradient(circle at 70% 80%, rgba(236, 72, 153, 0.05) 0%, transparent 50%)
    `,
    pointerEvents: 'none',
  },
}));

const StyledTabs = styled(Tabs)(({ theme }) => ({
  '& .MuiTabs-indicator': {
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    height: '4px',
    borderRadius: '2px',
  },
  '& .MuiTab-root': {
    textTransform: 'none',
    fontSize: '1.1rem',
    fontWeight: 600,
    color: '#64748b',
    '&.Mui-selected': {
      color: '#667eea',
    },
  },
}));

const SolutionCard = styled(Card)(({ theme }) => ({
  borderRadius: '20px',
  background: 'rgba(255, 255, 255, 0.9)',
  backdropFilter: 'blur(10px)',
  border: '1px solid rgba(255, 255, 255, 0.2)',
  boxShadow: '0 10px 30px rgba(0, 0, 0, 0.08)',
  transition: 'all 0.3s ease',
  '&:hover': {
    transform: 'translateY(-5px)',
    boxShadow: '0 20px 40px rgba(0, 0, 0, 0.15)',
  },
}));

const CTAButton = styled(Button)(({ theme }) => ({
  borderRadius: '25px',
  padding: '12px 32px',
  fontSize: '1rem',
  fontWeight: 600,
  textTransform: 'none',
  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  color: 'white',
  boxShadow: '0 8px 25px rgba(102, 126, 234, 0.3)',
  '&:hover': {
    background: 'linear-gradient(135deg, #5a6fd8 0%, #6a4190 100%)',
    boxShadow: '0 12px 35px rgba(102, 126, 234, 0.4)',
    transform: 'translateY(-2px)',
  },
  transition: 'all 0.3s ease',
}));

const solutionsData = [
  {
    id: 'support',
    label: 'Customer Support',
    title: 'Resolve Issues Faster with a Voice of Reassurance',
    description: 'Transform your customer support from a cost center to a loyalty driver. Askable provides an accessible, empathetic, and immediate first point of contact that resolves issues faster and improves satisfaction.',
    features: [
      {
        title: 'Instant Verbal Resolution',
        description: 'Customers get immediate, spoken answers 24/7, dramatically reducing wait times and customer frustration.',
      },
      {
        title: 'Reduce Call Center Volume',
        description: 'By handling Tier-1 and repetitive queries, Askable frees up your support agents and lowers operational costs.',
      },
      {
        title: 'Enhanced Accessibility',
        description: 'A voice-first interface makes support accessible to a wider range of customers, including those with visual impairments or difficulty typing.',
      },
    ],
    ctaText: 'Reimagine Your Customer Support',
  },
  {
    id: 'sales',
    label: 'Sales Enablement',
    title: 'Guide Every Buyer with a Personal AI Sales Consultant',
    description: 'Create a high-touch sales experience at scale. Askable acts as an on-demand sales expert on your website, guiding customers, answering product questions, and nurturing leads around the clock.',
    features: [
      {
        title: 'Voice-Guided Selling',
        description: 'Proactively assist shoppers by helping them compare products, understand features, and find what they\'re looking for, just like an in-store assistant.',
      },
      {
        title: '24/7 Lead Qualification',
        description: 'Engage every website visitor in a natural conversation, qualify their needs, and automatically schedule demos or route them to the right sales representative.',
      },
      {
        title: 'Overcome Purchase Hesitation',
        description: 'Instantly address last-minute questions and concerns at the point of decision, reducing cart abandonment and increasing revenue.',
      },
    ],
    ctaText: 'Amplify Your Sales Team',
  },
  {
    id: 'faq',
    label: 'FAQ Automation',
    title: 'Transform Your FAQ Page into a Conversation',
    description: 'Your customers don\'t want to read a wall of text. They want answers. Askable turns your static knowledge base into a dynamic, conversational resource where users can simply ask their questions and get instant, spoken replies.',
    features: [
      {
        title: '"Just Ask" Experience',
        description: 'Eliminate searching and scrolling. Users can get the exact information they need with a simple voice command.',
      },
      {
        title: 'Deeper Customer Insights',
        description: 'Discover what your customers really want to know. Askable\'s analytics show you the most common questions, revealing gaps in your content and product.',
      },
      {
        title: 'Consistent, Accurate Information',
        description: 'Ensure every customer gets the same, brand-approved answer every time, powered directly by your verified knowledge base.',
      },
    ],
    ctaText: 'Make Your Knowledge Base Talk',
  },
];

export const IndustrySolutionsSection: React.FC = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [activeTab, setActiveTab] = useState(0);

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
  };

  const currentSolution = solutionsData[activeTab];

  return (
    <SolutionsContainer>
      <Container maxWidth="lg">
        <Stack spacing={6}>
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
              Custom-Tuned for Your Industry's Needs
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
              A voice for every business
            </Typography>
          </Stack>

          {/* Tabs */}
          <Box sx={{ display: 'flex', justifyContent: 'center' }}>
            <StyledTabs
              value={activeTab}
              onChange={handleTabChange}
              variant={isMobile ? 'scrollable' : 'standard'}
              scrollButtons="auto"
              allowScrollButtonsMobile
            >
              {solutionsData.map((solution, index) => (
                <Tab key={solution.id} label={solution.label} />
              ))}
            </StyledTabs>
          </Box>

          {/* Solution Content */}
          <SolutionCard>
            <CardContent sx={{ p: 6 }}>
              <Stack spacing={4}>
                {/* Solution Header */}
                <Stack spacing={3} alignItems="center" textAlign="center">
                  <Typography
                    variant={isMobile ? 'h4' : 'h3'}
                    fontWeight={700}
                    sx={{
                      color: '#1a202c',
                      lineHeight: 1.2,
                    }}
                  >
                    {currentSolution.title}
                  </Typography>
                  <Typography
                    variant="h6"
                    sx={{
                      color: '#64748b',
                      fontWeight: 400,
                      lineHeight: 1.6,
                      maxWidth: 800,
                    }}
                  >
                    {currentSolution.description}
                  </Typography>
                </Stack>

                {/* Features Grid */}
                <Stack
                  direction={{ xs: 'column', md: 'row' }}
                  spacing={4}
                  sx={{ width: '100%' }}
                >
                  {currentSolution.features.map((feature, index) => (
                    <Box key={index} sx={{ flex: 1 }}>
                      <Stack spacing={2} textAlign="center">
                        <Typography
                          variant="h6"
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
                          }}
                        >
                          {feature.description}
                        </Typography>
                      </Stack>
                    </Box>
                  ))}
                </Stack>

                {/* CTA Button */}
                <Box sx={{ display: 'flex', justifyContent: 'center', pt: 2 }}>
                  <CTAButton size="large">
                    {currentSolution.ctaText}
                  </CTAButton>
                </Box>
              </Stack>
            </CardContent>
          </SolutionCard>
        </Stack>
      </Container>
    </SolutionsContainer>
  );
};

export default IndustrySolutionsSection;
