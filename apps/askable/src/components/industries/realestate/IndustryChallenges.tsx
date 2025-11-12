'use client';

import React from 'react';
import {
  Box,
  Container,
  Typography,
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
  Home,
  Business,
  Settings,
} from '@mui/icons-material';

export default function IndustryChallenges() {
  const theme = useTheme();

  const challenges = [
    {
      icon: <Home sx={{ fontSize: '2rem', color: '#667eea' }} />,
      emoji: '🏠',
      category: 'Residential Sales: Accelerating Qualified Leads',
      problems: [
        {
          problem: 'High CAC and wasted sales time on unqualified inquiries.',
          solution: 'Voice-Based Data Collection & Lead Qualification: Automatically vets prospects on budget, location preference, and purchase intent (e.g., "Are you pre-approved for a loan?") 24/7.',
          impact: 'Reduces effective CPL by up to 30% by handing off only high-intent leads to human agents.',
        },
        {
          problem: 'Customer frustration with ambiguous or slow answers on property details.',
          solution: 'Product Detailing & Knowledgeable Answering Engine: Provides instant, detailed specifications on amenities, Vastu alignment, and builder reputation based on your documents.',
          impact: 'Boosts customer confidence and increases inquiry-to-site-visit conversion by 15%.',
        },
      ],
    },
    {
      icon: <Business sx={{ fontSize: '2rem', color: '#764ba2' }} />,
      emoji: '🏢',
      category: 'Commercial Leasing: Reducing Transaction Friction',
      problems: [
        {
          problem: 'High-friction negotiations over complex lease terms (usable space, termination clauses).',
          solution: 'Document Champion (Lease T&Cs): Securely extracts and provides instant, accurate clarification on complex legal and financial clauses in the commercial lease document.',
          impact: 'Accelerates deal closure timeline by 10-20% by eliminating time spent on documentation clarification.',
        },
        {
          problem: 'Difficulty for international investors/tenants with local compliance.',
          solution: 'Multilingual & Compliance-Aware AI: Provides on-demand guidance on local RERA and compliance documentation in multiple languages.',
          impact: 'Increases high-value foreign institutional inquiries by 5-10% by lowering the initial information barrier.',
        },
      ],
    },
    {
      icon: <Settings sx={{ fontSize: '2rem', color: '#FF6B6B' }} />,
      emoji: '🔧',
      category: 'Property Management: Automating Administrative Overhead',
      problems: [
        {
          problem: 'High volume of administrative queries (rent, ledger, invoice) and dependence on human staff.',
          solution: '24/7 Knowledgeable Answering Engine: Integrates with your ledger system to automate handling of routine financial and administrative support.',
          impact: 'Achieves cost reduction of up to 30% in operational/call center expenses for routine admin.',
        },
        {
          problem: 'Delayed communication and friction on maintenance and tenant disputes (especially for NRIs).',
          solution: 'Voice-Based Data Collection (Reporting): Allows tenants to instantly log maintenance/repair requests and receive real-time policy clarification (e.g., "Who pays for X repair?").',
          impact: 'Reduces the volume of escalated tenant disputes by 20%, leading to higher NRI landlord satisfaction.',
        },
      ],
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
            🗺️ Strategic Application: Three Key Real Estate Sub-Categories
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
            Askable delivers measurable ROI across the most costly and complex segments of your business.
          </Typography>
        </Box>

        {challenges.map((category, categoryIndex) => (
          <Box key={categoryIndex} sx={{ mb: 6 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
              <Box sx={{ fontSize: '2rem' }}>{category.emoji}</Box>
              <Typography
                variant="h4"
                sx={{
                  fontWeight: 700,
                  color: '#1a202c',
                }}
              >
                {categoryIndex + 1}. {category.category}
              </Typography>
            </Box>

            <TableContainer component={Paper} sx={{ borderRadius: 3, boxShadow: '0 10px 40px rgba(0, 0, 0, 0.1)', mb: 4, overflowX: 'auto' }}>
              <Table sx={{ minWidth: 800 }}>
                <TableHead>
                  <TableRow sx={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
                    <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '1rem' }}>Application & Problem</TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '1rem' }}>Askable Solution (Use Case)</TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '1rem' }}>Measurable Impact</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {category.problems.map((item, index) => (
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
                      <TableCell sx={{ color: '#4a5568', maxWidth: 300 }}>
                        <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5 }}>
                          Problem:
                        </Typography>
                        {item.problem}
                      </TableCell>
                      <TableCell sx={{ color: '#4a5568', maxWidth: 300 }}>
                        <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5 }}>
                          Solution:
                        </Typography>
                        {item.solution}
                      </TableCell>
                      <TableCell sx={{ color: '#667eea', fontWeight: 600, maxWidth: 300 }}>
                        {item.impact}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        ))}
      </Container>
    </Box>
  );
}

