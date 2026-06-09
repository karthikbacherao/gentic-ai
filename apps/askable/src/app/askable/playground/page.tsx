"use client";

import { Suspense } from 'react';
import { CircularProgress, Box } from '@mui/material';
import { DashboardPlayground } from '@/components/operator/DashboardPlayground';

export default function PlaygroundPage() {
  return (
    <Suspense
      fallback={
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      }
    >
      <DashboardPlayground />
    </Suspense>
  );
}
