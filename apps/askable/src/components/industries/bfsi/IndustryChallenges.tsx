'use client';

import React from 'react';
import {
  Box,
  Container,
  Typography,
  Grid,
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableRow,
  TableHead,
  Paper,
  useTheme,
} from '@mui/material';
import {
  AccountBalance,
  Shield,
  CreditCard,
  TrendingUp,
} from '@mui/icons-material';

export default function IndustryChallenges() {
  const theme = useTheme();

  const challenges = [
    {
      icon: <AccountBalance sx={{ fontSize: '3rem', color: '#667eea' }} />,
      emoji: '🏦',
      title: 'Retail Banking',
      problem: 'High Cost-to-Serve (CTS) for routine, high-volume account management queries (balance, transfers).',
      solution: '24/7 Conversational Automation: Account status, transaction history, and guided password reset via voice.',
      impact: 'Deflect 60% of Tier-1 Calls. Results in $2.08 to $4.58 savings per interaction (EU benchmark).',
    },
    {
      icon: <Shield sx={{ fontSize: '3rem', color: '#764ba2' }} />,
      emoji: '🛡️',
      title: 'General Insurance',
      problem: 'Friction and Delay in the Claims (FNOL) process, driving high churn rates and operational costs.',
      solution: 'Intelligent Claims Intake & Triage: Guided, voice-based data collection and automated triage for immediate policy matching and status updates.',
      impact: '40% Reduction in Claims Resolution Time. Improves customer retention by mitigating service pain points.',
    },
    {
      icon: <CreditCard sx={{ fontSize: '3rem', color: '#FF6B6B' }} />,
      emoji: '💳',
      title: 'Lending & Credit Services',
      problem: 'Digital Friction and long cycle times from manual verification and status checks during loan origination.',
      solution: 'Document Champion & Real-Time Status: Automate data verification, eligibility checks, and provide instant application status updates via voice.',
      impact: 'Cuts Loan Processing Time by up to 70%. Reduces application drop-off rates and follow-up service costs.',
    },
    {
      icon: <TrendingUp sx={{ fontSize: '3rem', color: '#4CAF50' }} />,
      emoji: '📈',
      title: 'Wealth Management',
      problem: 'High Cost-to-Serve for Relationship Managers (RMs) who spend excessive time on low-value content retrieval and admin tasks.',
      solution: 'Advisor Augmentation & Compliant Content: Instant, compliant retrieval of investment content and automated administrative task summaries.',
      impact: 'Increases RM Capacity by 10-15%. Shifts focus to strategic advice (potential for 5.7x more revenue).',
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
            🌍 Strategic Applicability: 4 High-Impact BFSI Sub-Categories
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
            Askable is strategically designed to solve the High-Volume cost problems and the High-Margin revenue challenges across your core business lines.
          </Typography>
        </Box>

        <TableContainer component={Paper} sx={{ borderRadius: 3, boxShadow: '0 10px 40px rgba(0, 0, 0, 0.1)', mb: 4, overflowX: 'auto' }}>
          <Table sx={{ minWidth: 800 }}>
            <TableHead>
              <TableRow sx={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
                <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '1rem', whiteSpace: 'nowrap' }}>Sub-Category</TableCell>
                <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '1rem' }}>Top Problem Solved</TableCell>
                <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '1rem' }}>Askable Solution & Use Cases</TableCell>
                <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '1rem' }}>Measurable Impact</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {challenges.map((row, index) => (
                <TableRow
                  key={index}
                  sx={{
                    '&:nth-of-type(odd)': {
                      backgroundColor: 'rgba(102, 126, 234, 0.05)',
                    },
                    '&:hover': {
                      backgroundColor: 'rgba(102, 126, 234, 0.1)',
                    },
                  }}
                >
                  <TableCell sx={{ fontWeight: 600, color: '#1a202c', whiteSpace: 'nowrap' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <span style={{ fontSize: '1.5rem' }}>{row.emoji}</span>
                      <span>{row.title}</span>
                    </Box>
                  </TableCell>
                  <TableCell sx={{ color: '#4a5568', maxWidth: 300 }}>{row.problem}</TableCell>
                  <TableCell sx={{ color: '#4a5568', maxWidth: 300 }}>{row.solution}</TableCell>
                  <TableCell sx={{ color: '#667eea', fontWeight: 600, maxWidth: 300 }}>{row.impact}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Container>
    </Box>
  );
}

