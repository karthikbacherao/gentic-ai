'use client';

import React from 'react';
import { Box } from '@mui/material';
import TravelMasterzHero from '../../../components/customers/travel-masterz/TravelMasterzHero';
import SimpleFooter from '../../../components/SimpleFooter';

export default function TravelMasterzPage() {
  return (
    <Box
      sx={{
        margin: 0,
        padding: 0,
        overflowX: 'hidden',
      }}
    >
      <TravelMasterzHero />
      <SimpleFooter />
    </Box>
  );
}

