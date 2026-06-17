// @ts-nocheck
'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import { genticBillingPage } from '@/cms/gentic-dashboard';

export default function BillingPlansClient() {
  return (
    <Box sx={{ width: '100%', maxWidth: '800px' }}>
      <Typography variant="h4" gutterBottom>
        Plans
      </Typography>
      <Alert severity="info">{genticBillingPage.plansNote}</Alert>
    </Box>
  );
}
