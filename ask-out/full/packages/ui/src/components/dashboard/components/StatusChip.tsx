// @ts-nocheck
"use client";

import * as React from 'react';
import Chip from '@mui/material/Chip';

export type StatusType = 'Ready' | 'Processing' | 'Error';

const statusColorMap: Record<StatusType, 'success' | 'info' | 'error'> = {
  Ready: 'success',
  Processing: 'info',
  Error: 'error',
};

export default function StatusChip({ status }: { status: StatusType }) {
  const color = statusColorMap[status] ?? 'default';
  return <Chip size="small" label={status} color={color as any} variant="outlined" />;
}


