'use client';

import React from 'react';
import { Box } from '@mui/material';
import AnandamWorldCityHero from '../../../components/customers/anandam-world-city/AnandamWorldCityHero';
import SimpleFooter from '../../../components/SimpleFooter';

export default function AnandamWorldCityPage() {
  return (
    <Box
      sx={{
        margin: 0,
        padding: 0,
        overflowX: 'hidden',
      }}
    >
      <AnandamWorldCityHero />
      <SimpleFooter />
    </Box>
  );
}

