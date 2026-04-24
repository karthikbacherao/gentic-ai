'use client';

import React from 'react';
import {
  Box,
  Container,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';

type MatrixContent = typeof import('@/cms/askable-pricing').askablePricingPageContent.matrix;

type Props = { content: MatrixContent };

export default function PricingFeatureMatrix({ content }: Props) {
  return (
    <Box component="section" sx={{ py: { xs: 5, md: 8 }, bgcolor: 'transparent' }}>
      <Container maxWidth="lg">
        <Typography variant="h3" sx={{ fontWeight: 800, mb: 3, letterSpacing: '-0.02em' }}>{content.title}</Typography>
        <Box sx={{ overflowX: 'auto' }}>
          <Table stickyHeader size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 900 }}>Feature</TableCell>
                <TableCell sx={{ fontWeight: 900 }}>Starter</TableCell>
                <TableCell sx={{ fontWeight: 900 }}>Build</TableCell>
                <TableCell sx={{ fontWeight: 900 }}>Scale</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {content.sections.map((section) => (
                <React.Fragment key={section.name}>
                  <TableRow>
                    <TableCell colSpan={4} sx={{ fontWeight: 800, bgcolor: 'grey.100' }}>{section.name}</TableCell>
                  </TableRow>
                  {section.items.map((item) => (
                    <TableRow key={item.label}>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>{item.label}</Typography>
                          <Tooltip title={item.hint}><InfoOutlinedIcon sx={{ fontSize: 16, color: 'text.secondary' }} /></Tooltip>
                        </Box>
                      </TableCell>
                      <TableCell><CheckCircleIcon sx={{ color: '#6366f1' }} /></TableCell>
                      <TableCell><CheckCircleIcon sx={{ color: '#6366f1' }} /></TableCell>
                      <TableCell><CheckCircleIcon sx={{ color: '#6366f1' }} /></TableCell>
                    </TableRow>
                  ))}
                </React.Fragment>
              ))}
            </TableBody>
          </Table>
        </Box>
      </Container>
    </Box>
  );
}
