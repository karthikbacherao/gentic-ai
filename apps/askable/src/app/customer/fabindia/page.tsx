'use client';

import React from 'react';
import { Box } from '@mui/material';
import FabindiaHero from '../../../components/customers/fabindia/FabindiaHero';
import SimpleFooter from '../../../components/SimpleFooter';

export default function FabindiaPage() {
  return (
    <Box
      sx={{
        margin: 0,
        padding: 0,
        overflowX: 'hidden',
      }}
    >
      <FabindiaHero />
      <SimpleFooter />
    </Box>
  );
}

