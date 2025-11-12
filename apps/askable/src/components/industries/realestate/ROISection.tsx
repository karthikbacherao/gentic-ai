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

export default function ROISection() {
  const theme = useTheme();

  const metrics = [
    {
      metric: 'Cost Per Engagement (CEC)',
      cost: '~ $0.50 per 5-minute human call for routine tasks (e.g., amenity query, rent ledger check).',
      impact: 'Reduces CEC by ≥ 50% by handling high-volume, low-risk interactions instantly.',
    },
    {
      metric: 'Lead Qualification',
      cost: 'High human cost of sales agent time spent on unqualified leads (CPL up to ~ INR 5,000).',
      impact: 'AI handles 60% of initial qualification, ensuring your high-value sales team focuses only on budget-vetted prospects.',
    },
    {
      metric: 'Legal/Dispute Cost',
      cost: 'High risk and cost of disputes from ambiguity in commercial leases.',
      impact: 'Lowers risk of dispute-related costs by 40% by instantly providing compliance-aware clarity on documentation.',
    },
  ];

  return (
    <Box
      sx={{
        py: { xs: 8, md: 12 },
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        position: 'relative',
        '&::before': {
          content: '""',
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'radial-gradient(circle at 20% 80%, rgba(255, 255, 255, 0.1) 0%, transparent 50%), radial-gradient(circle at 80% 20%, rgba(255, 255, 255, 0.1) 0%, transparent 50%)',
          pointerEvents: 'none',
        },
      }}
    >
      <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 1 }}>
        <Box sx={{ textAlign: 'center', mb: 8 }}>
          <Typography
            variant="h2"
            sx={{
              fontSize: { xs: '2rem', md: '3rem' },
              fontWeight: 700,
              color: 'white',
              mb: 3,
            }}
          >
            💰 ROI Section: The Cost of Inaction
          </Typography>
          <Typography
            variant="h6"
            sx={{
              color: 'rgba(255, 255, 255, 0.9)',
              maxWidth: 800,
              mx: 'auto',
              lineHeight: 1.6,
              mb: 2,
            }}
          >
            Every unqualified phone call or slow response costs you an opportunity and money.
          </Typography>
        </Box>

        <TableContainer component={Paper} sx={{ borderRadius: 3, boxShadow: '0 10px 40px rgba(0, 0, 0, 0.1)' }}>
          <Table>
            <TableHead>
              <TableRow sx={{ background: 'rgba(255, 255, 255, 0.95)' }}>
                <TableCell sx={{ fontWeight: 700, fontSize: '1rem', color: '#1a202c' }}>Metric</TableCell>
                <TableCell sx={{ fontWeight: 700, fontSize: '1rem', color: '#1a202c' }}>Cost of Human Interaction (India Proxy: ~ 5 min.)</TableCell>
                <TableCell sx={{ fontWeight: 700, fontSize: '1rem', color: '#1a202c' }}>Askable Impact</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {metrics.map((row, index) => (
                <TableRow
                  key={index}
                  sx={{
                    backgroundColor: 'rgba(255, 255, 255, 0.95)',
                    '&:hover': {
                      backgroundColor: 'rgba(255, 255, 255, 1)',
                    },
                  }}
                >
                  <TableCell sx={{ fontWeight: 600, color: '#1a202c' }}>{row.metric}</TableCell>
                  <TableCell sx={{ color: '#4a5568' }}>{row.cost}</TableCell>
                  <TableCell sx={{ color: '#667eea', fontWeight: 600 }}>{row.impact}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Container>
    </Box>
  );
}

