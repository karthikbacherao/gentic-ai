'use client';

import { Box, CircularProgress, Typography } from '@mui/material';

interface LoadingSpinnerProps {
  message?: string;
  size?: number;
  color?: 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning';
  fullHeight?: boolean;
}

export default function LoadingSpinner({
  message = 'Loading...',
  size = 40,
  color = 'primary',
  fullHeight = false,
}: LoadingSpinnerProps) {
  return (
    <Box
      display="flex"
      flexDirection="column"
      alignItems="center"
      justifyContent="center"
      gap={2}
      minHeight={fullHeight ? '100vh' : '200px'}
    >
      <CircularProgress size={size} color={color} />
      {message && (
        <Typography variant="body2" color="text.secondary">
          {message}
        </Typography>
      )}
    </Box>
  );
}

// Compact version for inline use
export function InlineSpinner({ size = 20, color = 'primary' }: { size?: number; color?: 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning' }) {
  return <CircularProgress size={size} color={color} />;
}

// Button loading state
export function ButtonSpinner({ size = 20 }: { size?: number }) {
  return <CircularProgress size={size} color="inherit" />;
} 