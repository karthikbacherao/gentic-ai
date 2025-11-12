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
  ShoppingBag,
  Laptop,
  Category,
} from '@mui/icons-material';

export default function IndustryChallenges() {
  const theme = useTheme();

  const challenges = [
    {
      icon: <ShoppingBag sx={{ fontSize: '3rem', color: '#667eea' }} />,
      title: 'Fast Fashion & Apparel',
      challengeTitle: 'The Challenge: The Vicious Cycle of Returns & Abandonment',
      challenge: 'Sizing uncertainty leads to "bracketing" (buying multiple sizes), sky-high return costs, and cart abandonment.',
      solutionTitle: 'The Askable Solution: The 24/7 AI Size & Fit Assistant',
      solution: 'Askable provides instant, nuanced sizing advice and handles post-purchase anxiety 24/7.',
      features: [
        'Pre-Purchase Sizing: A customer can ask, "I\'m usually a size 10, but I have wide hips. How will this dress fit me?" Askable understands the nuance and checks your specific garment data to give an accurate recommendation.',
        '24/7 WISMO & Returns: Instantly automate 70%+ of "Where is my order?" and "How do I return this?" queries, freeing up your human agents.',
        'Vernacular Support: Penetrate high-growth markets (like Tier-2 and Tier-3 cities in India) by providing full-service support in local languages, not just English.',
        'Data-Driven Insight: Deploying an AI-driven fit assistant can reduce size-related returns by 10-15% and increase annual customer retention by 5%.',
      ],
    },
    {
      icon: <Laptop sx={{ fontSize: '3rem', color: '#764ba2' }} />,
      title: 'High-Value Consumer Electronics',
      challengeTitle: 'The Challenge: The 1% Conversion Hurdle',
      challenge: 'Your conversion rate is a razor-thin 0.5-1.5%. Customers need expert technical answers before committing to a high-value purchase, but your specialized support costs $40+/hr and isn\'t available at 11 PM.',
      solutionTitle: 'The Askable Solution: The 24/7 AI Technical Expert',
      solution: 'Askable\'s Advanced NLU (Natural Language Understanding) handles complex, comparative queries that basic chatbots and human agents can\'t.',
      features: [
        'Expert-Level Sales: Answers "Compare the M3 Pro chip in this laptop to the i9 in the other model for 4K video editing."',
        'L1/L2 Troubleshooting: Handles 50% of technical support queries (e.g., "My new drone won\'t calibrate to the controller") before they become a costly ticket.',
        'Peak-Trust Lead Capture: After solving a complex query, the AI asks, "Would you like me to email you the full comparison sheet?" This yields 1.5x higher lead conversion than static pop-up forms.',
        'Data-Driven Insight: By providing 24/7 expert consultation, E-commerce platforms can increase high-ticket conversion rates by 25% (e.g., from 1.0% to 1.25%).',
      ],
    },
    {
      icon: <Category sx={{ fontSize: '3rem', color: '#FF6B6B' }} />,
      title: 'D2C Specialty & Complex Goods',
      challengeTitle: 'The Challenge: Information Friction & Lost AOV',
      challenge: 'Customers abandon carts when they can\'t find complex information (e.g., compatibility, assembly, materials) buried in PDF manuals or spec sheets. You also miss cross-sell opportunities.',
      solutionTitle: 'The Askable Solution: The AI "Document Champion"',
      solution: 'Askable ingests your entire library of manuals, catalogs, and proprietary data, making it all instantly searchable by voice.',
      features: [
        'Unlock Complex Knowledge: Instantly answers, "Is this replacement filter compatible with the 2022 model of your air purifier?"',
        'Drive Up AOV: Proactively suggests high-relevance cross-sells. "I see you\'re buying the \'Atlas\' backpack. Customers who bought that also added the \'Helios\' power bank, which fits perfectly in the USB-C charging port."',
        'Sentiment-Aware Retention: Our NLU detects frustration in a user\'s voice and can proactively escalate the chat to a human agent, saving a high-value customer.',
        'Data-Driven Insight: AI-driven personalization can increase Average Order Value (AOV) for returning customers by 15-20% and reduce human agent reliance for complex queries by 60%.',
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
            🛍️ Your E-commerce Challenge, Solved.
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
            A one-size-fits-all AI doesn't work. The challenges of Fast Fashion are not the same as High-Value Electronics. Askable provides industry-specific solutions that target your biggest revenue drains and opportunities.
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

