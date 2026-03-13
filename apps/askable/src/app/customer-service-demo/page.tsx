import React, { Suspense } from 'react';
import { Box } from '@mui/material';
import CustomerServiceDemoPageClient from './CustomerServiceDemoPageClient';

export default function CustomerServiceDemoPage() {
  return (
    <Box
      sx={{
        margin: 0,
        padding: 0,
        minHeight: '100vh',
        bgcolor: 'background.default',
      }}
    >
      <Suspense fallback={null}>
        <CustomerServiceDemoPageClient />
      </Suspense>
    </Box>
  );
}

