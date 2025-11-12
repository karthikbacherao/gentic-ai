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
  Flight,
  Hotel,
  TravelExplore,
} from '@mui/icons-material';

export default function IndustryChallenges() {
  const theme = useTheme();

  const challenges = [
    {
      icon: <TravelExplore sx={{ fontSize: '3rem', color: '#667eea' }} />,
      title: 'For Online Travel Agencies (OTAs)',
      challengeTitle: 'The Challenge: High customer acquisition costs (CAC) and booking drop-offs',
      challenge: 'High customer acquisition costs (CAC) and booking drop-offs, especially from global audiences wary of language barriers and complex policies.',
      solutionTitle: 'The Solution: Convert Research Intent into Direct Revenue',
      solution: 'Askable helps OTAs convert high-intent travelers by addressing language barriers and policy confusion.',
      features: [
        'Multilingual Booking Assurance: Guide non-native speakers through high-friction payment and policy pages in their own language. Reduce booking drop-off rates by 15-20% and build the trust needed to convert.',
        'AI-Powered Upsell: Don\'t wait for checkout. When a user asks about a destination, Askable conversationally suggests travel insurance, excursions, or car rentals, increasing Average Order Value (AOV) by over 10%.',
        'Conversion Leak Analytics: Our dashboard shows you the exact questions users ask before they abandon their cart. Stop guessing and fix the hidden friction in your funnel.',
      ],
    },
    {
      icon: <Flight sx={{ fontSize: '3rem', color: '#764ba2' }} />,
      title: 'For Airlines & Air Transport',
      challengeTitle: 'The Challenge: Sky-high operational costs and customer frustration',
      challenge: 'Sky-high operational costs in call centers (especially in the EU, with agent wages up to $55/hr) and massive customer frustration during disruptions.',
      solutionTitle: 'The Solution: Automate Complexity, Master Disruption',
      solution: 'Askable automates complex policy inquiries and provides scalable support during disruptions.',
      features: [
        'Intelligent Policy Triage: Instantly automate complex, policy-driven inquiries like refunds, schedule changes, and baggage fees. Reduce Average Handling Time (AHT) by 40% and cut call center OpEx by up to 30%.',
        'Proactive Disruption Management: When flights are cancelled, provide instant, scalable, and sentiment-aware answers 24/7. Stop the flood of repeat calls and reduce customer complaints regarding the same issue by 30%.',
        'Error-Free Data Capture: Use voice-based data collection to handle booking modifications or ancillary service add-ons, reducing manual data entry errors by 25% and cutting down on after-call work.',
      ],
    },
    {
      icon: <Hotel sx={{ fontSize: '3rem', color: '#FF6B6B' }} />,
      title: 'For Hospitality (Hotels & Accommodations)',
      challengeTitle: 'The Challenge: Over-reliance on high-commission OTAs and overwhelmed staff',
      challenge: 'Over-reliance on high-commission OTAs (15-25% per booking) and front desk staff being overwhelmed by repetitive, low-value questions.',
      solutionTitle: 'The Solution: Recapture Direct Revenue & Enhance Guest Service',
      solution: 'Askable helps hotels convert direct bookings and automate routine inquiries.',
      features: [
        'Direct Booking Conversion: Askable acts as your 24/7 online concierge, engaging website visitors to answer property-specific questions and qualify leads. Shift 8-12% of bookings from high-commission OTAs directly to your profitable channel.',
        'Automated In-Stay Concierge: Deflect 40% of routine front desk calls (e.g., "What\'s the Wi-Fi password?", "What time is breakfast?", "Send extra towels"). This frees your human staff to focus on high-touch, personalized guest experiences that build loyalty.',
        'Predictive Personalization: Analyze conversational data to see what guests really want. If guests keep asking about local tours, proactively offer a package. Use these insights to improve repeat booking rates by 5-8%.',
      ],
    },
  ];

  return (
    <Box
      sx={{
        py: { xs: 8, md: 12 },
        background: 'white',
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
            An AI Strategy for Every Sector of Your Travel Business
          </Typography>
          <Typography
            variant="h6"
            sx={{
              color: '#4a5568',
              maxWidth: 800,
              mx: 'auto',
              lineHeight: 1.6,
            }}
          >
            Your challenges aren't generic, and your AI shouldn't be either. Askable provides targeted solutions that drive measurable results for decision-makers across the travel ecosystem.
          </Typography>
        </Box>

        <Grid container spacing={6}>
          {challenges.map((item, index) => (
            <Grid key={index} size={{ xs: 12 }}>
              <Card
                sx={{
                  borderRadius: 3,
                  boxShadow: '0 10px 40px rgba(0, 0, 0, 0.1)',
                  overflow: 'hidden',
                }}
              >
                <CardContent sx={{ p: { xs: 3, md: 5 } }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
                    <Box sx={{ mr: 3 }}>
                      {item.icon}
                    </Box>
                    <Typography
                      variant="h4"
                      sx={{
                        fontWeight: 700,
                        color: '#1a202c',
                      }}
                    >
                      {index + 1}. {item.title}
                    </Typography>
                  </Box>

                  <Box sx={{ mb: 4, pl: { xs: 0, md: 10 } }}>
                    <Typography
                      variant="h6"
                      sx={{
                        fontWeight: 600,
                        color: '#667eea',
                        mb: 1,
                      }}
                    >
                      {item.challengeTitle}
                    </Typography>
                    <Typography
                      variant="body1"
                      sx={{
                        color: '#4a5568',
                        lineHeight: 1.6,
                        mb: 3,
                      }}
                    >
                      {item.challenge}
                    </Typography>

                    <Typography
                      variant="h6"
                      sx={{
                        fontWeight: 600,
                        color: '#764ba2',
                        mb: 1,
                      }}
                    >
                      {item.solutionTitle}
                    </Typography>
                    <Typography
                      variant="body1"
                      sx={{
                        color: '#4a5568',
                        lineHeight: 1.6,
                        mb: 3,
                      }}
                    >
                      {item.solution}
                    </Typography>

                    <Box component="ul" sx={{ pl: 2, m: 0 }}>
                      {item.features.map((feature, featureIndex) => {
                        const colonIndex = feature.indexOf(':');
                        const title = colonIndex > -1 ? feature.substring(0, colonIndex) : '';
                        const description = colonIndex > -1 ? feature.substring(colonIndex + 1).trim() : feature;
                        return (
                          <Typography
                            key={featureIndex}
                            component="li"
                            variant="body2"
                            sx={{
                              color: '#4a5568',
                              mb: 2,
                              lineHeight: 1.7,
                            }}
                          >
                            {title && <strong>{title}:</strong>} {description}
                          </Typography>
                        );
                      })}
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

