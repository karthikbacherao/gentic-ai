'use client';

import Chip from '@mui/material/Chip';

export type StatusType = 'Ready' | 'Processing' | 'Error';

const statusColorMap: Record<StatusType, 'success' | 'info' | 'error'> = {
  Ready: 'success',
  Processing: 'info',
  Error: 'error',
};

export default function StatusChip({ status }: { status: StatusType }) {
  return <Chip size="small" label={status} color={statusColorMap[status]} variant="outlined" />;
}
