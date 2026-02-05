'use client';

import React from 'react';
import Link from 'next/link';
import { Box, Container, Typography, Stack } from '@mui/material';

export default function DemoLandingFooter() {
  return (
    <Box
      component="footer"
      sx={{
        py: 4,
        background: '#0f0f23',
        borderTop: '1px solid rgba(255,255,255,0.08)',
      }}
    >
      <Container maxWidth="lg">
        <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems="center" spacing={2}>
          <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.6)' }}>
            © {new Date().getFullYear()} Askable by Gentic AI. All rights reserved.
          </Typography>
          <Stack direction="row" spacing={3}>
            <Typography component={Link} href="/" variant="body2" sx={{ color: 'rgba(255,255,255,0.7)', textDecoration: 'none', '&:hover': { color: 'white' } }}>
              Home
            </Typography>
            <Typography component={Link} href="#request-demo" variant="body2" sx={{ color: 'rgba(255,255,255,0.7)', textDecoration: 'none', '&:hover': { color: 'white' } }}>
              Request a Demo
            </Typography>
          </Stack>
        </Stack>
      </Container>
    </Box>
  );
}
