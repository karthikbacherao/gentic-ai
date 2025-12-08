'use client';

import React from 'react';
import { Box } from '@mui/material';
import HappyInvestorHero from '../../../components/customers/happy-investor/HappyInvestorHero';
import SimpleFooter from '../../../components/SimpleFooter';

export default function HappyInvestorPage() {
  return (
    <Box
      sx={{
        margin: 0,
        padding: 0,
        overflowX: 'hidden',
      }}
    >
      <HappyInvestorHero />
      <SimpleFooter />
    </Box>
  );
}

