'use client';

import React from 'react';
import { Box } from '@mui/material';
import FridoHero from '../../../components/customers/frido/FridoHero';
import SimpleFooter from '../../../components/SimpleFooter';

export default function FridoPage() {
  return (
    <Box
      sx={{
        margin: 0,
        padding: 0,
        overflowX: 'hidden',
      }}
    >
      <FridoHero />
      <SimpleFooter />
    </Box>
  );
}

