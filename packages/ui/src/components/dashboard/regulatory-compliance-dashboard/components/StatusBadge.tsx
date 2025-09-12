// @ts-nocheck
"use client";

import * as React from 'react';
import { useTheme } from '@mui/material/styles';
import Chip from '@mui/material/Chip';
import { styled } from '@mui/material/styles';

export type StatusType = 
  | 'compliant' 
  | 'overdue' 
  | 'pending' 
  | 'approved' 
  | 'rejected' 
  | 'warning' 
  | 'info' 
  | 'success' 
  | 'error';

export interface StatusBadgeProps {
  status: StatusType;
  label: string;
  variant?: 'filled' | 'outlined';
  size?: 'small' | 'medium';
  showIcon?: boolean;
  sx?: any;
}

const statusConfig = {
  compliant: {
    color: 'success' as const,
    icon: '✓',
  },
  overdue: {
    color: 'error' as const,
    icon: '⚠',
  },
  pending: {
    color: 'warning' as const,
    icon: '⏳',
  },
  approved: {
    color: 'success' as const,
    icon: '✓',
  },
  rejected: {
    color: 'error' as const,
    icon: '✗',
  },
  warning: {
    color: 'warning' as const,
    icon: '⚠',
  },
  info: {
    color: 'info' as const,
    icon: 'ℹ',
  },
  success: {
    color: 'success' as const,
    icon: '✓',
  },
  error: {
    color: 'error' as const,
    icon: '✗',
  },
};

const StyledChip = styled(Chip, {
  shouldForwardProp: (prop) => !['statusType'].includes(prop as string),
})<{ statusType: StatusType }>(({ theme, statusType }) => {
  const config = statusConfig[statusType];
  const color = theme.palette[config.color];
  
  return {
    fontWeight: 500,
    fontSize: theme.sizing === 'compact' ? '0.75rem' : theme.sizing === 'dense' ? '0.8125rem' : '0.875rem',
    height: theme.sizing === 'compact' ? 20 : theme.sizing === 'dense' ? 24 : 28,
    '& .MuiChip-label': {
      paddingLeft: theme.sizing === 'compact' ? 6 : theme.sizing === 'dense' ? 8 : 10,
      paddingRight: theme.sizing === 'compact' ? 6 : theme.sizing === 'dense' ? 8 : 10,
    },
    '& .MuiChip-icon': {
      fontSize: theme.sizing === 'compact' ? '0.875rem' : theme.sizing === 'dense' ? '1rem' : '1.125rem',
      marginLeft: theme.sizing === 'compact' ? 4 : theme.sizing === 'dense' ? 6 : 8,
    },
  };
});

export default function StatusBadge({
  status,
  label,
  variant = 'filled',
  size = 'medium',
  showIcon = true,
  sx,
}: StatusBadgeProps) {
  const theme = useTheme();
  const config = statusConfig[status];

  return (
    <StyledChip
      statusType={status}
      label={label}
      color={config.color}
      variant={variant}
      size={size}
      icon={showIcon ? <span>{config.icon}</span> : undefined}
      sx={{
        ...sx,
        ...(theme.sizing === 'compact' && {
          fontSize: '0.75rem',
          height: 20,
        }),
        ...(theme.sizing === 'dense' && {
          fontSize: '0.8125rem',
          height: 24,
        }),
      }}
    />
  );
} 