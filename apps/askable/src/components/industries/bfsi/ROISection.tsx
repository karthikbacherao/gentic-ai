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

export default function ROISection() {
  const theme = useTheme();

  const metrics = [
    {
      metric: 'Operational Cost',
      problem: 'High-volume routine calls cost up to $4.58/interaction (EU).',
      impact: '40-60% Reduction in cost per interaction.',
      takeaway: 'Immediate Hard ROI. Free up capital from Tier-1 support.',
    },
    {
      metric: 'Resolution Time',
      problem: 'Long claims or application processing times drive churn.',
      impact: 'Up to 70% Cut in loan processing. 40% Faster claim resolution.',
      takeaway: 'Competitive Advantage. Superior speed drives client retention.',
    },
    {
      metric: 'Agent Efficiency',
      problem: 'Agents spend time on low-value tasks (e.g., status checks).',
      impact: '60-70% Deflection of routine calls; 10-15% capacity gain for RMs.',
      takeaway: 'Focus on High-Value. Shift human capital to complex sales and advisory.',
    },
    {
      metric: 'Client Retention (CSAT)',
      problem: 'Acquiring a new client is 5x-25x more expensive than retaining one.',
      impact: 'Up to 38% Increase in Customer Satisfaction (CSAT).',
      takeaway: 'Mitigate High CAC. Voice AI is your crucial defense against churn.',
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
            💡 The Executive Mandate: Transform Cost Centers into Profit Engines
          </Typography>
          <Typography
            variant="h6"
            sx={{
              color: '#4a5568',
              maxWidth: 800,
              mx: 'auto',
              lineHeight: 1.6,
              mb: 2,
            }}
          >
            The BFSI sector requires a shift from traditional, reactive service to proactive engagement. Manual support processes are now the biggest block to scalability and competitive standardization. Askable is the strategic ICT investment that delivers immediate hard ROI in high-labor-cost regions and massive scalability (Soft ROI) in growth markets.
          </Typography>
          <Typography
            variant="h6"
            sx={{
              color: '#667eea',
              fontWeight: 600,
              mb: 4,
            }}
          >
            Data-Driven Insights for Decision Makers
          </Typography>
        </Box>

        <TableContainer component={Paper} sx={{ borderRadius: 3, boxShadow: '0 10px 40px rgba(0, 0, 0, 0.1)' }}>
          <Table>
            <TableHead>
              <TableRow sx={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
                <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '1rem' }}>Financial Metric</TableCell>
                <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '1rem' }}>Benchmark Problem</TableCell>
                <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '1rem' }}>Askable's Impact (Projected)</TableCell>
                <TableCell sx={{ color: 'white', fontWeight: 700, fontSize: '1rem' }}>Executive Takeaway</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {metrics.map((row, index) => (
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
                  <TableCell sx={{ fontWeight: 600, color: '#1a202c' }}>{row.metric}</TableCell>
                  <TableCell sx={{ color: '#4a5568' }}>{row.problem}</TableCell>
                  <TableCell sx={{ color: '#667eea', fontWeight: 600 }}>{row.impact}</TableCell>
                  <TableCell sx={{ color: '#4a5568' }}>{row.takeaway}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Container>
    </Box>
  );
}

