'use client';

import React from 'react';
import { Box, Button, Card, CardContent, Container, Stack, Typography } from '@mui/material';

export default function SocialProofSection() {
  return (
    <Box sx={{ minHeight: '100vh', py: { xs: 6, md: 8 }, display: 'flex', alignItems: 'center', background: '#eef2ff' }}>
      <Container maxWidth="lg">
        <Stack spacing={3} sx={{ mb: 4 }}>
          <Typography variant="overline" sx={{ color: '#475569', letterSpacing: 1.2, fontWeight: 700 }}>
            Social Proof
          </Typography>
          <Typography variant="h3" sx={{ fontWeight: 800, color: '#0f172a', lineHeight: 1.15 }}>
            Trusted by teams that track outcomes, not hype
          </Typography>
          <Typography sx={{ color: '#475569', maxWidth: 900 }}>
            Real customer stories with measurable before-and-after results help reduce risk and speed up decisions.
          </Typography>
        </Stack>

        <Card sx={{ borderRadius: 3, border: '1px solid #e2e8f0', boxShadow: 'none' }}>
          <CardContent sx={{ p: { xs: 3, md: 4 } }}>
            <Stack spacing={3}>
              <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} useFlexGap flexWrap="wrap">
                {['LOGO', 'LOGO', 'LOGO', 'LOGO', 'LOGO'].map((logo, idx) => (
                  <Box
                    key={`${logo}-${idx}`}
                    sx={{
                      px: 2.5,
                      py: 1.2,
                      borderRadius: 2,
                      border: '1px solid #e2e8f0',
                      background: '#fff',
                      color: '#64748b',
                      fontWeight: 700,
                      fontSize: 13,
                    }}
                  >
                    {logo}
                  </Box>
                ))}
              </Stack>

              <Box sx={{ p: { xs: 2, md: 2.5 }, borderRadius: 2, border: '1px solid #e2e8f0', background: '#fff' }}>
                <Typography sx={{ color: '#0f172a', fontWeight: 700, fontSize: { xs: 18, md: 20 }, lineHeight: 1.4 }}>
                  “Askable reduced missed calls by 62% and doubled qualified inbound demos in 6 weeks.”
                </Typography>
                <Typography sx={{ color: '#64748b', mt: 1 }}>
                  Case study highlights: 6-week rollout, faster first response, and measurable conversion lift.
                </Typography>
              </Box>

              <Button variant="outlined" sx={{ textTransform: 'none', width: 'fit-content' }}>
                Read customer stories
              </Button>
            </Stack>
          </CardContent>
        </Card>
      </Container>
    </Box>
  );
}
