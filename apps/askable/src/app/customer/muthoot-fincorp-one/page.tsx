'use client';

import React from 'react';
import { Box } from '@mui/material';
import MuthootFinCorpOneHero from '../../../components/customers/muthoot-fincorp-one/MuthootFinCorpOneHero';
import SimpleFooter from '../../../components/SimpleFooter';

export default function MuthootFinCorpOnePage() {
  return (
    <Box
      sx={{
        margin: 0,
        padding: 0,
        overflowX: 'hidden',
      }}
    >
      <MuthootFinCorpOneHero />
      <SimpleFooter />
    </Box>
  );
}

