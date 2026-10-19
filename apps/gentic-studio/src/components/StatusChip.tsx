'use client';

import * as React from 'react';
import { Chip, type ChipProps } from '@mui/material';
import { alpha, type Theme } from '@mui/material/styles';

type SoftKind = 'completed' | 'ready' | 'running' | 'failed' | 'default';

function softKind(status: string): SoftKind {
  if (status === 'completed' || status === 'done' || status === 'finished') return 'completed';
  if (status === 'ready' || status === 'awaiting_publish' || status === 'pending') return 'ready';
  if (status === 'running' || status === 'publishing') return 'running';
  if (status === 'failed' || status === 'error') return 'failed';
  return 'default';
}

function softSx(kind: SoftKind) {
  return (theme: Theme) => {
    switch (kind) {
      case 'completed':
        return {
          bgcolor: alpha(theme.palette.success.main, 0.14),
          color: theme.palette.success.dark,
          borderColor: alpha(theme.palette.success.main, 0.28),
          fontWeight: 500,
        };
      case 'ready':
        return {
          bgcolor: alpha(theme.palette.warning.main, 0.14),
          color: theme.palette.warning.dark,
          borderColor: alpha(theme.palette.warning.main, 0.28),
          fontWeight: 500,
        };
      case 'running':
        return {
          bgcolor: alpha(theme.palette.info.main, 0.12),
          color: theme.palette.info.dark,
          borderColor: alpha(theme.palette.info.main, 0.28),
          fontWeight: 500,
        };
      case 'failed':
        return {
          bgcolor: alpha(theme.palette.error.main, 0.12),
          color: theme.palette.error.dark,
          borderColor: alpha(theme.palette.error.main, 0.28),
          fontWeight: 500,
        };
      default:
        return {
          bgcolor: alpha(theme.palette.text.primary, 0.06),
          color: theme.palette.text.secondary,
          borderColor: alpha(theme.palette.text.primary, 0.12),
        };
    }
  };
}

/** Soft pastel status chip — lighter than default filled success/warning. */
export function StatusChip({
  status,
  label,
  size = 'small',
  variant = 'outlined',
  ...rest
}: {
  status: string;
  label?: React.ReactNode;
} & Omit<ChipProps, 'color' | 'label'>) {
  return (
    <Chip
      size={size}
      variant={variant}
      label={label ?? status}
      sx={softSx(softKind(status))}
      {...rest}
    />
  );
}
