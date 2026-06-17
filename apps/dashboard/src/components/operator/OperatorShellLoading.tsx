'use client';

import * as React from 'react';
import Typography from '@mui/material/Typography';
import Skeleton from '@mui/material/Skeleton';
import Box from '@mui/material/Box';

export default function OperatorShellLoading({ label = 'Loading…' }: { label?: string }) {
  return (
    <Box>
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        {label}
      </Typography>
      <Skeleton variant="rounded" height={360} />
    </Box>
  );
}
