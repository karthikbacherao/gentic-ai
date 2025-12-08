'use client';

import React from 'react';
import { Box } from '@mui/material';
import SupertailsHero from '../../../components/customers/supertails/SupertailsHero';
import SimpleFooter from '../../../components/SimpleFooter';

export default function SupertailsPage() {
  return (
    <Box
      sx={{
        margin: 0,
        padding: 0,
        overflowX: 'hidden',
      }}
    >
      <SupertailsHero />
      <SimpleFooter />
    </Box>
  );
}

