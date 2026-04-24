'use client';

import React from 'react';
import { Box, Button, Card, CardContent, Container, Stack, Typography } from '@mui/material';

const stakeholderSignals = [
  {
    role: 'For CEO / Owner',
    detail: 'Revenue impact snapshots and cost-efficiency indicators for quick decision confidence.',
  },
  {
    role: 'For Operations Lead',
    detail: 'Workflow reliability, fallback paths, and escalation controls across channels.',
  },
  {
    role: 'For Sales Lead',
    detail: 'Qualification lift, response speed, and buyer intent capture visibility.',
  },
  {
    role: 'For IT / Admin',
    detail: 'Security posture, integration readiness, and auditable controls.',
  },
];

export default function TrustSignalsSection() {
  return (
    <Box sx={{ minHeight: '100vh', py: { xs: 6, md: 8 }, display: 'flex', alignItems: 'center', background: '#f8fafc' }}>
      <Container maxWidth="lg">
        <Stack spacing={3} sx={{ mb: 4 }}>
          <Typography variant="overline" sx={{ color: '#475569', letterSpacing: 1.2, fontWeight: 700 }}>
            Trust Signals
          </Typography>
          <Typography variant="h3" sx={{ fontWeight: 800, color: '#0f172a', lineHeight: 1.15 }}>
            Built to satisfy every stakeholder in the buying cycle
          </Typography>
          <Typography sx={{ color: '#475569', maxWidth: 900 }}>
            B2B decisions are rarely made by one person. This layer addresses the concerns of leadership,
            operations, revenue, and technical evaluators in one view.
          </Typography>
        </Stack>

        <Card sx={{ borderRadius: 3, border: '1px solid #e2e8f0', boxShadow: 'none' }}>
          <CardContent sx={{ p: { xs: 2.5, md: 3 } }}>
            <Stack spacing={2.2}>
              {stakeholderSignals.map((item) => (
                <Box
                  key={item.role}
                  sx={{
                    border: '1px solid #e2e8f0',
                    borderRadius: 2,
                    p: 2,
                    background: '#fff',
                  }}
                >
                  <Typography sx={{ fontWeight: 700, color: '#0f172a', mb: 0.5 }}>{item.role}</Typography>
                  <Typography sx={{ color: '#475569' }}>{item.detail}</Typography>
                </Box>
              ))}

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.2} sx={{ pt: 0.5 }}>
                <Button variant="outlined" sx={{ textTransform: 'none' }}>
                  Read customer stories
                </Button>
                <Button variant="outlined" sx={{ textTransform: 'none' }}>
                  View security overview
                </Button>
                <Button variant="outlined" sx={{ textTransform: 'none' }}>
                  Explore integrations
                </Button>
              </Stack>
            </Stack>
          </CardContent>
        </Card>
      </Container>
    </Box>
  );
}
