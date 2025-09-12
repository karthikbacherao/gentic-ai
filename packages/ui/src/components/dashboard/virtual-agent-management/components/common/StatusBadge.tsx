// @ts-nocheck
import React from 'react';
import { Chip, Box } from '@mui/material';
import { FiberManualRecord } from '@mui/icons-material';

interface StatusBadgeProps {
  status: 'Active' | 'Inactive' | 'Error' | 'Needs Training' | 'Positive' | 'Negative' | 'Warning' | 'Pending';
  size?: 'small' | 'medium';
  variant?: 'filled' | 'outlined';
  spacing?: 'compact' | 'dense' | 'standard';
}

const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  size = 'small',
  variant = 'filled',
  spacing = 'standard',
}) => {
  const getStatusConfig = () => {
    switch (status) {
      case 'Active':
      case 'Positive':
        return {
          color: 'success' as const,
          iconColor: '#4caf50',
        };
      case 'Inactive':
      case 'Pending':
        return {
          color: 'default' as const,
          iconColor: '#9e9e9e',
        };
      case 'Error':
      case 'Negative':
        return {
          color: 'error' as const,
          iconColor: '#f44336',
        };
      case 'Needs Training':
      case 'Warning':
        return {
          color: 'warning' as const,
          iconColor: '#ff9800',
        };
      default:
        return {
          color: 'default' as const,
          iconColor: '#9e9e9e',
        };
    }
  };

  const { color, iconColor } = getStatusConfig();

  const getSpacingValue = () => {
    switch (spacing) {
      case 'compact':
        return { height: 20, fontSize: '0.625rem' };
      case 'dense':
        return { height: 24, fontSize: '0.75rem' };
      case 'standard':
      default:
        return { height: 28, fontSize: '0.875rem' };
    }
  };

  const spacingConfig = getSpacingValue();

  return (
    <Chip
      icon={
        <FiberManualRecord 
          sx={{ 
            color: iconColor, 
            fontSize: spacing === 'compact' ? '0.5rem' : '0.75rem' 
          }} 
        />
      }
      label={status}
      color={color}
      variant={variant}
      size={size}
      sx={{
        height: spacingConfig.height,
        fontSize: spacingConfig.fontSize,
        fontWeight: 500,
        '& .MuiChip-icon': {
          ml: spacing === 'compact' ? 0.5 : 1,
        },
        '& .MuiChip-label': {
          px: spacing === 'compact' ? 0.5 : 1,
        },
      }}
    />
  );
};

export default StatusBadge; 