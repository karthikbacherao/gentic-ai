'use client';

import React from 'react';
import { Box, Button, Card, CardContent, Container, Stack, Typography } from '@mui/material';

const websiteFeatures = [
  'Embedded chat experiences',
  'Guided qualification flows',
  'Lead capture + CRM sync',
  'Context handoff to humans',
];

const telephonyFeatures = [
  'Inbound call answering',
  'Instant outbound callback',
  'Smart routing + disposition tagging',
  'Call summaries and transcripts',
];

export default function FeatureSplitSection() {
  return (
    <Box sx={{ minHeight: '100vh', py: { xs: 6, md: 8 }, display: 'flex', alignItems: 'center', background: '#f8fafc' }}>
      <Container maxWidth="lg">
        <Stack spacing={3} sx={{ mb: 4 }}>
          <Typography variant="overline" sx={{ color: '#475569', letterSpacing: 1.2, fontWeight: 700 }}>
            Feature Split
          </Typography>
          <Typography variant="h3" sx={{ fontWeight: 800, color: '#0f172a', lineHeight: 1.15 }}>
            Website and telephony, fully first-class
          </Typography>
          <Typography sx={{ color: '#475569', maxWidth: 900 }}>
            Compare channel strengths quickly. Both surfaces are designed for production-grade performance and seamless handoff.
          </Typography>
        </Stack>

        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2.5}>
          <Card sx={{ flex: 1, borderRadius: 3, border: '1px solid #e2e8f0', boxShadow: 'none' }}>
            <CardContent sx={{ p: { xs: 2.5, md: 3 } }}>
              <Stack spacing={1.6}>
                <Typography variant="h5" sx={{ fontWeight: 700, color: '#0f172a' }}>
                  Website Agents
                </Typography>
                {websiteFeatures.map((item) => (
                  <Typography key={item} sx={{ color: '#475569' }}>
                    - {item}
                  </Typography>
                ))}
                <Button variant="outlined" sx={{ textTransform: 'none', width: 'fit-content', mt: 1 }}>
                  View website agent features
                </Button>
              </Stack>
            </CardContent>
          </Card>

          <Card sx={{ flex: 1, borderRadius: 3, border: '1px solid #e2e8f0', boxShadow: 'none' }}>
            <CardContent sx={{ p: { xs: 2.5, md: 3 } }}>
              <Stack spacing={1.6}>
                <Typography variant="h5" sx={{ fontWeight: 700, color: '#0f172a' }}>
                  Telephony Agents
                </Typography>
                {telephonyFeatures.map((item) => (
                  <Typography key={item} sx={{ color: '#475569' }}>
                    - {item}
                  </Typography>
                ))}
                <Button variant="outlined" sx={{ textTransform: 'none', width: 'fit-content', mt: 1 }}>
                  View telephony agent features
                </Button>
              </Stack>
            </CardContent>
          </Card>
        </Stack>
      </Container>
    </Box>
  );
}
