'use client';

import React from 'react';
import { Box } from '@mui/material';
import SkinQHero from '../../../components/customers/skinq/SkinQHero';
import SimpleFooter from '../../../components/SimpleFooter';

export default function SkinQPage() {
  return (
    <Box
      sx={{
        margin: 0,
        padding: 0,
        overflowX: 'hidden',
      }}
    >
      <SkinQHero />
      <SimpleFooter />
    </Box>
  );
}

