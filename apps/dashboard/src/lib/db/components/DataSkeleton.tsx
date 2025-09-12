'use client';

import { Box, Skeleton, Card, CardContent, Grid } from '@mui/material';

interface DataSkeletonProps {
  type?: 'table' | 'card' | 'list' | 'form';
  rows?: number;
  columns?: number;
  showAvatar?: boolean;
  showActions?: boolean;
}

export default function DataSkeleton({
  type = 'table',
  rows = 5,
  columns = 4,
  showAvatar = false,
  showActions = false,
}: DataSkeletonProps) {
  if (type === 'table') {
    return (
      <Box>
        {/* Header skeleton */}
        <Box display="flex" gap={2} mb={2}>
          <Skeleton variant="rectangular" width={200} height={40} />
          <Skeleton variant="rectangular" width={100} height={40} />
          <Skeleton variant="rectangular" width={150} height={40} />
        </Box>
        
        {/* Table rows */}
        {Array.from({ length: rows }).map((_, index) => (
          <Box key={index} display="flex" gap={2} mb={1}>
            {showAvatar && (
              <Skeleton variant="circular" width={40} height={40} />
            )}
            {Array.from({ length: columns }).map((_, colIndex) => (
              <Skeleton
                key={colIndex}
                variant="rectangular"
                width={colIndex === 0 ? 200 : 150}
                height={20}
              />
            ))}
            {showActions && (
              <Box display="flex" gap={1}>
                <Skeleton variant="rectangular" width={60} height={30} />
                <Skeleton variant="rectangular" width={60} height={30} />
              </Box>
            )}
          </Box>
        ))}
      </Box>
    );
  }

  if (type === 'card') {
    return (
      <Grid container spacing={2}>
        {Array.from({ length: rows }).map((_, index) => (
          <Grid size={{ xs: 12, sm: 6, md: 4 }} key={index}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" mb={2}>
                  {showAvatar && (
                    <Skeleton variant="circular" width={50} height={50} sx={{ mr: 2 }} />
                  )}
                  <Box flex={1}>
                    <Skeleton variant="text" width="80%" height={24} />
                    <Skeleton variant="text" width="60%" height={20} />
                  </Box>
                </Box>
                <Skeleton variant="text" width="100%" height={16} />
                <Skeleton variant="text" width="90%" height={16} />
                <Skeleton variant="text" width="70%" height={16} />
                {showActions && (
                  <Box display="flex" gap={1} mt={2}>
                    <Skeleton variant="rectangular" width={80} height={32} />
                    <Skeleton variant="rectangular" width={80} height={32} />
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    );
  }

  if (type === 'list') {
    return (
      <Box>
        {Array.from({ length: rows }).map((_, index) => (
          <Box key={index} display="flex" alignItems="center" gap={2} mb={2}>
            {showAvatar && (
              <Skeleton variant="circular" width={40} height={40} />
            )}
            <Box flex={1}>
              <Skeleton variant="text" width="70%" height={20} />
              <Skeleton variant="text" width="50%" height={16} />
            </Box>
            {showActions && (
              <Skeleton variant="rectangular" width={60} height={30} />
            )}
          </Box>
        ))}
      </Box>
    );
  }

  if (type === 'form') {
    return (
      <Box>
        <Skeleton variant="text" width="60%" height={32} sx={{ mb: 3 }} />
        {Array.from({ length: rows }).map((_, index) => (
          <Box key={index} mb={3}>
            <Skeleton variant="text" width="30%" height={20} sx={{ mb: 1 }} />
            <Skeleton variant="rectangular" width="100%" height={40} />
          </Box>
        ))}
        <Box display="flex" gap={2} mt={4}>
          <Skeleton variant="rectangular" width={100} height={40} />
          <Skeleton variant="rectangular" width={100} height={40} />
        </Box>
      </Box>
    );
  }

  return null;
}

// Specific skeleton components for common use cases
export function AgentCardSkeleton() {
  return (
    <Card>
      <CardContent>
        <Box display="flex" alignItems="center" mb={2}>
          <Skeleton variant="circular" width={50} height={50} sx={{ mr: 2 }} />
          <Box flex={1}>
            <Skeleton variant="text" width="80%" height={24} />
            <Skeleton variant="text" width="60%" height={20} />
          </Box>
        </Box>
        <Skeleton variant="text" width="100%" height={16} />
        <Skeleton variant="text" width="90%" height={16} />
        <Box display="flex" gap={1} mt={2}>
          <Skeleton variant="rectangular" width={80} height={32} />
          <Skeleton variant="rectangular" width={80} height={32} />
        </Box>
      </CardContent>
    </Card>
  );
}

export function ConversationListSkeleton() {
  return (
    <Box>
      {Array.from({ length: 5 }).map((_, index) => (
        <Box key={index} display="flex" alignItems="center" gap={2} mb={2} p={2} border="1px solid #eee" borderRadius={1}>
          <Skeleton variant="circular" width={40} height={40} />
          <Box flex={1}>
            <Skeleton variant="text" width="70%" height={20} />
            <Skeleton variant="text" width="50%" height={16} />
          </Box>
          <Skeleton variant="rectangular" width={80} height={24} />
        </Box>
      ))}
    </Box>
  );
}

export function AnalyticsChartSkeleton() {
  return (
    <Box>
      <Skeleton variant="text" width="40%" height={24} sx={{ mb: 2 }} />
      <Skeleton variant="rectangular" width="100%" height={300} />
      <Box display="flex" gap={2} mt={2}>
        <Skeleton variant="rectangular" width={100} height={20} />
        <Skeleton variant="rectangular" width={100} height={20} />
        <Skeleton variant="rectangular" width={100} height={20} />
      </Box>
    </Box>
  );
} 