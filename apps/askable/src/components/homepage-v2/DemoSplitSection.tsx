'use client';

import React from 'react';
import { Box, Button, Card, CardContent, Container, Stack, Typography } from '@mui/material';

export default function DemoSplitSection() {
  return (
    <Box sx={{ minHeight: '100vh', py: { xs: 6, md: 8 }, display: 'flex', alignItems: 'center', background: '#f3e8ff' }}>
      <Container maxWidth="lg">
        <Stack spacing={3} sx={{ mb: 4 }}>
          <Typography variant="overline" sx={{ color: '#475569', letterSpacing: 1.2, fontWeight: 700 }}>
            Live Demo Paths
          </Typography>
          <Typography variant="h3" sx={{ fontWeight: 800, color: '#0f172a', lineHeight: 1.15 }}>
            Experience Askable across voice and web
          </Typography>
          <Typography sx={{ color: '#475569', maxWidth: 860 }}>
            Validate response quality instantly. Run a telephony simulation or test website conversation flows before setup.
          </Typography>
        </Stack>

        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2.5}>
          <Card sx={{ flex: 1, borderRadius: 3, border: '1px solid #e2e8f0', boxShadow: 'none' }}>
            <CardContent sx={{ p: { xs: 2.5, md: 3 } }}>
              <Stack spacing={1.8}>
                <Typography variant="h5" sx={{ fontWeight: 700, color: '#0f172a' }}>
                  Live Voice Demo
                </Typography>
                <Typography sx={{ color: '#475569' }}>
                  Hear real-time handling for inbound calls, callback requests, and smart routing escalation.
                </Typography>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.2}>
                  <Button variant="contained" href="/exotel/test-call" sx={{ textTransform: 'none' }}>
                    Call now
                  </Button>
                  <Button variant="outlined" href="/exotel/test-call" sx={{ textTransform: 'none' }}>
                    Request callback
                  </Button>
                </Stack>
              </Stack>
            </CardContent>
          </Card>

          <Card sx={{ flex: 1, borderRadius: 3, border: '1px solid #e2e8f0', boxShadow: 'none' }}>
            <CardContent sx={{ p: { xs: 2.5, md: 3 } }}>
              <Stack spacing={1.8}>
                <Typography variant="h5" sx={{ fontWeight: 700, color: '#0f172a' }}>
                  Live Web Demo
                </Typography>
                <Typography sx={{ color: '#475569' }}>
                  Test lead qualification, contextual responses, and handoff behavior directly in a website flow.
                </Typography>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.2}>
                  <Button variant="contained" href="/agent/askable-sales?auto-start=true" sx={{ textTransform: 'none' }}>
                    Start web demo
                  </Button>
                  <Button variant="outlined" href="/demo-landing" sx={{ textTransform: 'none' }}>
                    Use sample scenario
                  </Button>
                </Stack>
              </Stack>
            </CardContent>
          </Card>
        </Stack>
      </Container>
    </Box>
  );
}
