'use client';

import React from 'react';
import Link from 'next/link';
import { AppBar, Toolbar, Typography, Box, Container, Button } from '@mui/material';

export default function DemoLandingNav() {
  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        background: 'rgba(15, 15, 35, 0.85)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid rgba(255,255,255,0.08)',
      }}
    >
      <Container maxWidth="lg">
        <Toolbar disableGutters sx={{ py: 1.5 }}>
          <Typography
            component={Link}
            href="/"
            variant="h5"
            sx={{
              fontWeight: 700,
              color: 'white',
              textDecoration: 'none',
              letterSpacing: '-0.02em',
            }}
          >
            Askable
          </Typography>
          <Box sx={{ flexGrow: 1 }} />
          <Button
            component={Link}
            href="#request-demo"
            variant="contained"
            sx={{
              borderRadius: 2,
              px: 3,
              py: 1,
              fontWeight: 600,
              textTransform: 'none',
              backgroundColor: 'white',
              color: '#667eea',
              '&:hover': {
                backgroundColor: 'rgba(255,255,255,0.9)',
                transform: 'translateY(-1px)',
              },
            }}
          >
            Request a Demo
          </Button>
        </Toolbar>
      </Container>
    </AppBar>
  );
}
