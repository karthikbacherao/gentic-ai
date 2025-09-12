// @ts-nocheck
"use client";

import * as React from 'react';
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import LinearProgress from '@mui/material/LinearProgress';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import { styled } from '@mui/material/styles';

export interface SpinnerProps {
  size?: 'small' | 'medium' | 'large';
  message?: string;
  variant?: 'circular' | 'linear';
  color?: 'primary' | 'secondary' | 'success' | 'error' | 'warning' | 'info';
  fullScreen?: boolean;
  sx?: any;
}

const StyledCircularProgress = styled(CircularProgress)(({ theme }) => ({
  ...(theme.sizing === 'compact' && {
    '& .MuiCircularProgress-circle': {
      strokeWidth: 2,
    },
  }),
  ...(theme.sizing === 'dense' && {
    '& .MuiCircularProgress-circle': {
      strokeWidth: 2.5,
    },
  }),
}));

const sizeMap = {
  small: 24,
  medium: 40,
  large: 60,
};

export default function Spinner({
  size = 'medium',
  message,
  variant = 'circular',
  color = 'primary',
  fullScreen = false,
  sx,
}: SpinnerProps) {
  const theme = useTheme();

  const spinnerContent = (
    <Stack
      direction="column"
      alignItems="center"
      justifyContent="center"
      spacing={message ? 2 : 0}
      sx={{
        ...(fullScreen && {
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(255, 255, 255, 0.8)',
          zIndex: theme.zIndex.modal + 1,
        }),
        ...sx,
      }}
    >
      {variant === 'circular' ? (
        <StyledCircularProgress
          size={sizeMap[size]}
          color={color}
          sx={{
            ...(theme.sizing === 'compact' && {
              '& .MuiCircularProgress-circle': {
                strokeWidth: 2,
              },
            }),
            ...(theme.sizing === 'dense' && {
              '& .MuiCircularProgress-circle': {
                strokeWidth: 2.5,
              },
            }),
          }}
        />
      ) : (
        <Box sx={{ width: '100%', maxWidth: 200 }}>
          <LinearProgress
            color={color}
            sx={{
              height: theme.sizing === 'compact' ? 4 : theme.sizing === 'dense' ? 6 : 8,
            }}
          />
        </Box>
      )}
      
      {message && (
        <Typography
          variant="body2"
          color="text.secondary"
          align="center"
          sx={{
            fontSize: theme.sizing === 'compact' ? '0.75rem' : '0.875rem',
            maxWidth: 300,
          }}
        >
          {message}
        </Typography>
      )}
    </Stack>
  );

  if (fullScreen) {
    return spinnerContent;
  }

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 200,
        ...sx,
      }}
    >
      {spinnerContent}
    </Box>
  );
}

 