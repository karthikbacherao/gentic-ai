'use client';

import React from 'react';
import { Box, Card, CardContent, Container, Stack, Typography } from '@mui/material';

const faqs = [
  'How quickly can I launch?',
  'Can I use my existing phone number?',
  'How does instant callback work?',
  'Can agents transfer to humans?',
  'Which integrations are supported?',
  'How is my data secured?',
];

export default function FAQSection() {
  return (
    <Box
      sx={{
        minHeight: '100vh',
        py: { xs: 6, md: 8 },
        display: 'flex',
        alignItems: 'center',
        background: 'linear-gradient(180deg, #eef2ff 0%, #f5f3ff 100%)',
      }}
    >
      <Container maxWidth="lg">
        <Stack spacing={3} sx={{ mb: 4 }}>
          <Typography variant="overline" sx={{ color: '#475569', letterSpacing: 1.2, fontWeight: 700 }}>
            FAQ
          </Typography>
          <Typography variant="h3" sx={{ fontWeight: 800, color: '#0f172a', lineHeight: 1.15 }}>
            Common questions before launch
          </Typography>
          <Typography sx={{ color: '#475569', maxWidth: 860 }}>
            Reduce uncertainty with direct answers on implementation, telephony readiness, integration support, and security.
          </Typography>
        </Stack>

        <Card sx={{ borderRadius: 3, border: '1px solid #e2e8f0', boxShadow: 'none', background: '#fff' }}>
          <CardContent sx={{ p: { xs: 2.5, md: 3 } }}>
            <Stack spacing={1.2}>
              {faqs.map((q) => (
                <Box key={q} sx={{ border: '1px solid #e2e8f0', borderRadius: 2, p: 1.8, background: '#fff' }}>
                  <Typography sx={{ color: '#0f172a', fontWeight: 600 }}>Q: {q}</Typography>
                </Box>
              ))}
            </Stack>
          </CardContent>
        </Card>
      </Container>
    </Box>
  );
}
