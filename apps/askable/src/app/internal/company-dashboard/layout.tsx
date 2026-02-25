"use client";

import * as React from 'react';
import { Box } from '@mui/material';

export default function CompanyDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Box sx={{ maxWidth: 960, mx: 'auto', px: 2, py: 4 }}>
      {children}
    </Box>
  );
}

