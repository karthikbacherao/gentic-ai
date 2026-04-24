'use client';

import React from 'react';
import { Box, Button, Card, CardContent, Container, Stack, Typography } from '@mui/material';

const plans = [
  {
    name: 'Starter',
    description: 'For small teams',
    points: ['Agent seats', 'Conversations per month', 'Basic integrations'],
    cta: 'See pricing',
  },
  {
    name: 'Growth',
    description: 'For scaling operations',
    points: ['Higher volume limits', 'Voice minute bundles', 'Advanced integrations'],
    cta: 'See pricing',
  },
  {
    name: 'Enterprise',
    description: 'For large organizations',
    points: ['Custom security/compliance', 'Dedicated support', 'SLA + governance'],
    cta: 'Talk to sales',
  },
];

export default function PricingPreviewSection() {
  return (
    <Box
      sx={{
        minHeight: '100vh',
        py: { xs: 6, md: 8 },
        display: 'flex',
        alignItems: 'center',
        background: 'linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%)',
      }}
    >
      <Container maxWidth="lg">
        <Stack spacing={3} sx={{ mb: 4 }}>
          <Typography variant="overline" sx={{ color: '#475569', letterSpacing: 1.2, fontWeight: 700 }}>
            Pricing Preview
          </Typography>
          <Typography variant="h3" sx={{ fontWeight: 800, color: '#0f172a', lineHeight: 1.15 }}>
            Choose the plan that matches your growth stage
          </Typography>
          <Typography sx={{ color: '#475569', maxWidth: 860 }}>
            Start with a right-sized package now and scale channel volume, automation depth, and support coverage as you grow.
          </Typography>
        </Stack>

        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2.5}>
          {plans.map((plan) => (
            <Card
              key={plan.name}
              sx={{ flex: 1, borderRadius: 3, border: '1px solid #e2e8f0', boxShadow: 'none', background: '#fff' }}
            >
              <CardContent sx={{ p: 3 }}>
                <Stack spacing={1.4}>
                  <Typography variant="h5" sx={{ fontWeight: 700, color: '#0f172a' }}>
                    {plan.name}
                  </Typography>
                  <Typography sx={{ color: '#64748b' }}>{plan.description}</Typography>
                  {plan.points.map((point) => (
                    <Typography key={point} sx={{ color: '#475569' }}>
                      - {point}
                    </Typography>
                  ))}
                  <Button variant="outlined" sx={{ textTransform: 'none', width: 'fit-content', mt: 1 }}>
                    {plan.cta}
                  </Button>
                </Stack>
              </CardContent>
            </Card>
          ))}
        </Stack>
      </Container>
    </Box>
  );
}
