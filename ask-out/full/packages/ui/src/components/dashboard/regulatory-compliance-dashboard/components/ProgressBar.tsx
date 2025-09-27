// @ts-nocheck
"use client";

import * as React from 'react';
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import LinearProgress from '@mui/material/LinearProgress';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import { styled } from '@mui/material/styles';

export interface ProgressBarProps {
  value: number;
  maxValue?: number;
  label?: string;
  showPercentage?: boolean;
  showValue?: boolean;
  color?: 'primary' | 'secondary' | 'success' | 'error' | 'warning' | 'info';
  variant?: 'determinate' | 'indeterminate';
  size?: 'small' | 'medium' | 'large';
  sx?: any;
}

const StyledLinearProgress = styled(LinearProgress, {
  shouldForwardProp: (prop) => !['progressSize'].includes(prop as string),
})<{ progressSize: 'small' | 'medium' | 'large' }>(({ theme, progressSize }) => ({
  borderRadius: theme.shape.borderRadius,
  ...(progressSize === 'small' && {
    height: 4,
  }),
  ...(progressSize === 'medium' && {
    height: 8,
  }),
  ...(progressSize === 'large' && {
    height: 12,
  }),
  ...(theme.sizing === 'compact' && {
    height: 4,
  }),
  ...(theme.sizing === 'dense' && {
    height: 6,
  }),
}));

export default function ProgressBar({
  value,
  maxValue = 100,
  label,
  showPercentage = true,
  showValue = false,
  color = 'primary',
  variant = 'determinate',
  size = 'medium',
  sx,
}: ProgressBarProps) {
  const theme = useTheme();
  const percentage = Math.min(Math.max((value / maxValue) * 100, 0), 100);
  const displayValue = variant === 'determinate' ? percentage : undefined;

  return (
    <Box sx={{ width: '100%', ...sx }}>
      {(label || showValue || showPercentage) && (
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
          sx={{ mb: theme.sizing === 'compact' ? 0.5 : 1 }}
        >
          {label && (
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{
                fontSize: theme.sizing === 'compact' ? '0.75rem' : '0.875rem',
                fontWeight: 500,
              }}
            >
              {label}
            </Typography>
          )}
          <Stack direction="row" spacing={1} alignItems="center">
            {showValue && (
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{
                  fontSize: theme.sizing === 'compact' ? '0.75rem' : '0.875rem',
                }}
              >
                {value}/{maxValue}
              </Typography>
            )}
            {showPercentage && variant === 'determinate' && (
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{
                  fontSize: theme.sizing === 'compact' ? '0.75rem' : '0.875rem',
                  fontWeight: 500,
                }}
              >
                {Math.round(percentage)}%
              </Typography>
            )}
          </Stack>
        </Stack>
      )}
      <StyledLinearProgress
        progressSize={size}
        variant={variant}
        value={displayValue}
        color={color}
        sx={{
          ...(theme.sizing === 'compact' && {
            height: 4,
          }),
          ...(theme.sizing === 'dense' && {
            height: 6,
          }),
        }}
      />
    </Box>
  );
} 