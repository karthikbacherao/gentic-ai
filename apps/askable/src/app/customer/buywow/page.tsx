'use client';

import React from 'react';
import { Box } from '@mui/material';
import BuyWowHero from '../../../components/customers/buywow/BuyWowHero';
import SimpleFooter from '../../../components/SimpleFooter';

export default function BuyWowPage() {
  return (
    <Box
      sx={{
        margin: 0,
        padding: 0,
        overflowX: 'hidden',
      }}
    >
      <BuyWowHero />
      <SimpleFooter />
    </Box>
  );
}

