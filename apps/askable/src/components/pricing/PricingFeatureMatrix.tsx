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
import RemoveRoundedIcon from '@mui/icons-material/RemoveRounded';

type MatrixContent = typeof import('@/cms/askable-pricing').askablePricingPageContent.matrix;

type Props = { content: MatrixContent };

const SCALE_ONLY = new Set(['Custom Guardrails', 'Private Infrastructure']);
const BUILD_AND_ABOVE = new Set([
  'CRM Integrations (Salesforce/HubSpot)',
  'Secure Data Collection',
  'Emotional Intelligence NLU',
]);

function hasFeature(label: string, plan: 'starter' | 'build' | 'scale') {
  if (SCALE_ONLY.has(label)) return plan === 'scale';
  if (BUILD_AND_ABOVE.has(label)) return plan === 'build' || plan === 'scale';
  return true;
}

function FeatureAvailabilityIcon({ available }: { available: boolean }) {
  if (available) {
    return <CheckCircleIcon sx={{ color: '#6366f1' }} />;
  }
  return <RemoveRoundedIcon sx={{ color: 'text.disabled' }} />;
}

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
                      <TableCell><FeatureAvailabilityIcon available={hasFeature(item.label, 'starter')} /></TableCell>
                      <TableCell><FeatureAvailabilityIcon available={hasFeature(item.label, 'build')} /></TableCell>
                      <TableCell><FeatureAvailabilityIcon available={hasFeature(item.label, 'scale')} /></TableCell>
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
