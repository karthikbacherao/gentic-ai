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
  Speed,
  AttachMoney,
} from '@mui/icons-material';

export default function DataDrivenInsights() {
  const theme = useTheme();

  const insights = [
    {
      icon: <TrendingUp sx={{ fontSize: '2.5rem', color: '#667eea' }} />,
      focus: 'Sales Focus',
      data: '44% of customers find the property assessment experience most impactful.',
      hypothesis: 'Askable provides instant, trustworthy property specifications, aiming to increase conversion from site-visit-scheduled to booked property by 15-25%.',
    },
    {
      icon: <Speed sx={{ fontSize: '2.5rem', color: '#764ba2' }} />,
      focus: 'Transaction Friction',
      data: '50% of commercial customers cite the point-of-sale as the most impactful stage.',
      hypothesis: 'AI-driven clarity on complex lease terms (e.g., usable vs. rental square footage) will accelerate commercial deal closure by 10-20%.',
    },
    {
      icon: <AttachMoney sx={{ fontSize: '2.5rem', color: '#FF6B6B' }} />,
      focus: 'Operational Cost',
      data: 'Managing financial admin and disputes for NRIs is costly.',
      hypothesis: 'Automating routine queries (rent ledger, invoice) can yield a 30% cost reduction in operational/call center expenses.',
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
            📊 Data-Driven Insights for Decision Makers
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
            Meaningful data to guide your investment in Voice AI.
          </Typography>
        </Box>

        <Grid container spacing={4}>
          {insights.map((insight, index) => (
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
                    {insight.icon}
                  </Box>
                  
                  <Typography
                    variant="h6"
                    sx={{
                      fontWeight: 600,
                      color: '#667eea',
                      mb: 2,
                      textAlign: 'center',
                    }}
                  >
                    {insight.focus}
                  </Typography>
                  
                  <Typography
                    variant="body1"
                    sx={{
                      color: '#4a5568',
                      lineHeight: 1.6,
                      mb: 2,
                      fontWeight: 500,
                    }}
                  >
                    {insight.data}
                  </Typography>

                  <Box
                    sx={{
                      mt: 'auto',
                      p: 2,
                      borderRadius: 2,
                      background: 'rgba(102, 126, 234, 0.05)',
                      border: '1px solid rgba(102, 126, 234, 0.2)',
                    }}
                  >
                    <Typography
                      variant="body2"
                      sx={{
                        color: '#667eea',
                        fontWeight: 600,
                        mb: 0.5,
                      }}
                    >
                      Hypothesis:
                    </Typography>
                    <Typography
                      variant="body2"
                      sx={{
                        color: '#4a5568',
                        lineHeight: 1.6,
                      }}
                    >
                      {insight.hypothesis}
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

