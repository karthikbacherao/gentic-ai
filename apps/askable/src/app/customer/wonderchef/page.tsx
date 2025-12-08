'use client';

import React from 'react';
import { Box } from '@mui/material';
import WonderchefHero from '../../../components/customers/wonderchef/WonderchefHero';
import SimpleFooter from '../../../components/SimpleFooter';

export default function WonderchefPage() {
  return (
    <Box
      sx={{
        margin: 0,
        padding: 0,
        overflowX: 'hidden',
      }}
    >
      <WonderchefHero />
      <SimpleFooter />
    </Box>
  );
}

