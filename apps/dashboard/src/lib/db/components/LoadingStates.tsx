// Loading state components for data fetching patterns

import React from 'react';
import { Box, CircularProgress, Skeleton, Card, CardContent, Typography, Grid } from '@mui/material';

// Simple spinner component
export function LoadingSpinner({ size = 40, message = 'Loading...' }: { size?: number; message?: string }) {
  return (
    <Box
      display="flex"
      flexDirection="column"
      alignItems="center"
      justifyContent="center"
      minHeight="200px"
      gap={2}
    >
      <CircularProgress size={size} />
      {message && (
        <Typography variant="body2" color="text.secondary">
          {message}
        </Typography>
      )}
    </Box>
  );
}

// Skeleton for create-agent page
export function CreateAgentSkeleton() {
  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' } }}>
      {/* Header skeleton */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
        <Skeleton variant="rectangular" width={120} height={36} />
        <Skeleton variant="text" width={200} height={32} />
      </Box>

      <Grid container spacing={3}>
        {/* Stepper skeleton */}
        <Grid size={{ xs: 12, lg: 4 }}>
          <Card>
            <CardContent>
              <Skeleton variant="text" width="60%" height={32} sx={{ mb: 2 }} />
              <Box sx={{ mt: 2 }}>
                {[1, 2, 3].map((step) => (
                  <Box key={step} sx={{ mb: 3 }}>
                    <Skeleton variant="text" width="80%" height={24} sx={{ mb: 1 }} />
                    <Skeleton variant="text" width="60%" height={16} />
                  </Box>
                ))}
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Main content skeleton */}
        <Grid size={{ xs: 12, lg: 8 }}>
          <Card>
            <CardContent>
              <Skeleton variant="text" width="40%" height={32} sx={{ mb: 3 }} />
              
              {/* Filter skeleton */}
              <Skeleton variant="rectangular" width="100%" height={56} sx={{ mb: 3 }} />
              
              {/* Template cards skeleton */}
              <Grid container spacing={3}>
                {[1, 2, 3, 4].map((card) => (
                  <Grid key={card} size={{ xs: 12, md: 6 }}>
                    <Card sx={{ p: 2 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                        <Skeleton variant="circular" width={40} height={40} sx={{ mr: 2 }} />
                        <Box flex={1}>
                          <Skeleton variant="text" width="70%" height={24} sx={{ mb: 1 }} />
                          <Skeleton variant="text" width="50%" height={16} />
                        </Box>
                      </Box>
                      <Skeleton variant="text" width="100%" height={16} sx={{ mb: 1 }} />
                      <Skeleton variant="text" width="80%" height={16} sx={{ mb: 2 }} />
                      <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                        <Skeleton variant="rounded" width={80} height={24} />
                        <Skeleton variant="rounded" width={80} height={24} />
                        <Skeleton variant="rounded" width={80} height={24} />
                      </Box>
                      <Skeleton variant="text" width="40%" height={16} />
                    </Card>
                  </Grid>
                ))}
              </Grid>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}

// Skeleton for templates page
export function TemplatesSkeleton() {
  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' } }}>
      {/* Header skeleton */}
      <Box sx={{ mb: 4 }}>
        <Skeleton variant="text" width="60%" height={48} sx={{ mb: 2 }} />
        <Skeleton variant="text" width="80%" height={24} />
      </Box>

      {/* Stats cards skeleton */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {[1, 2, 3, 4].map((stat) => (
          <Grid key={stat} size={{ xs: 12, sm: 6, lg: 3 }}>
            <Card>
              <CardContent>
                <Skeleton variant="text" width="40%" height={24} sx={{ mb: 1 }} />
                <Skeleton variant="text" width="60%" height={32} sx={{ mb: 2 }} />
                <Skeleton variant="rectangular" width="100%" height={60} />
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Controls skeleton */}
      <Box sx={{ mb: 3, display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
        <Skeleton variant="rectangular" width={300} height={40} />
        <Skeleton variant="rectangular" width={150} height={40} />
        <Skeleton variant="rectangular" width={120} height={40} />
        <Skeleton variant="rectangular" width={100} height={40} />
      </Box>

      {/* Template grid skeleton */}
      <Grid container spacing={3}>
        {[1, 2, 3, 4, 5, 6].map((template) => (
          <Grid key={template} size={{ xs: 12, md: 6, lg: 4 }}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <Skeleton variant="circular" width={48} height={48} sx={{ mr: 2 }} />
                  <Box flex={1}>
                    <Skeleton variant="text" width="80%" height={24} sx={{ mb: 1 }} />
                    <Skeleton variant="rounded" width={100} height={24} />
                  </Box>
                </Box>
                <Skeleton variant="text" width="100%" height={16} sx={{ mb: 2 }} />
                <Skeleton variant="text" width="90%" height={16} sx={{ mb: 2 }} />
                <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                  <Skeleton variant="rounded" width={80} height={24} />
                  <Skeleton variant="rounded" width={80} height={24} />
                  <Skeleton variant="rounded" width={80} height={24} />
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Skeleton variant="text" width="30%" height={16} />
                  <Skeleton variant="rectangular" width={80} height={32} />
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Box>
  );
}

/** Grid of agent cards for the agents list loader. */
export function AgentsGridSkeleton() {
  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' } }}>
      <Box sx={{ mb: 3 }}>
        <Skeleton variant="text" width="40%" height={48} sx={{ mb: 1 }} />
        <Skeleton variant="text" width="60%" height={24} />
      </Box>
      <Grid container spacing={3} sx={{ mb: 3 }}>
        {[1, 2, 3, 4].map((stat) => (
          <Grid key={stat} size={{ xs: 12, sm: 6, lg: 3 }}>
            <Card>
              <CardContent>
                <Skeleton variant="text" width="50%" height={24} sx={{ mb: 1 }} />
                <Skeleton variant="text" width="30%" height={36} />
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
      <Grid container spacing={3}>
        {[1, 2, 3, 4, 5, 6].map((card) => (
          <Grid key={card} size={{ xs: 12, sm: 6, lg: 4 }}>
            <AgentCardSkeleton />
          </Grid>
        ))}
      </Grid>
    </Box>
  );
}

// Skeleton for agent cards
export function AgentCardSkeleton() {
  return (
    <Card sx={{ minWidth: 275, mb: 2 }}>
      <CardContent>
        <Skeleton variant="text" width="60%" height={32} sx={{ mb: 1 }} />
        <Skeleton variant="text" width="40%" height={24} sx={{ mb: 2 }} />
        <Skeleton variant="rectangular" width="100%" height={100} sx={{ mb: 2 }} />
        <Box display="flex" gap={1} mb={1}>
          <Skeleton variant="rounded" width={80} height={24} />
          <Skeleton variant="rounded" width={80} height={24} />
        </Box>
        <Skeleton variant="text" width="30%" height={20} />
      </CardContent>
    </Card>
  );
}

// Skeleton for conversation items
export function ConversationSkeleton() {
  return (
    <Card sx={{ minWidth: 275, mb: 2 }}>
      <CardContent>
        <Box display="flex" alignItems="center" gap={2} mb={2}>
          <Skeleton variant="circular" width={40} height={40} />
          <Box flex={1}>
            <Skeleton variant="text" width="50%" height={24} />
            <Skeleton variant="text" width="30%" height={20} />
          </Box>
        </Box>
        <Skeleton variant="text" width="100%" height={20} sx={{ mb: 1 }} />
        <Skeleton variant="text" width="80%" height={20} sx={{ mb: 1 }} />
        <Skeleton variant="text" width="60%" height={20} />
      </CardContent>
    </Card>
  );
}

// Skeleton for analytics cards
export function AnalyticsCardSkeleton() {
  return (
    <Card sx={{ minWidth: 200, mb: 2 }}>
      <CardContent>
        <Skeleton variant="text" width="40%" height={24} sx={{ mb: 1 }} />
        <Skeleton variant="text" width="60%" height={32} sx={{ mb: 2 }} />
        <Skeleton variant="rectangular" width="100%" height={60} />
      </CardContent>
    </Card>
  );
}

// Skeleton for table rows
export function TableRowSkeleton({ columns = 5 }: { columns?: number }) {
  return (
    <Box display="flex" gap={2} p={2} borderBottom="1px solid #eee">
      {Array.from({ length: columns }).map((_, index) => (
        <Skeleton key={index} variant="text" width={`${100 / columns}%`} height={20} />
      ))}
    </Box>
  );
}

// Skeleton for user cards
export function UserCardSkeleton() {
  return (
    <Card sx={{ minWidth: 275, mb: 2 }}>
      <CardContent>
        <Box display="flex" alignItems="center" gap={2} mb={2}>
          <Skeleton variant="circular" width={50} height={50} />
          <Box flex={1}>
            <Skeleton variant="text" width="60%" height={24} />
            <Skeleton variant="text" width="40%" height={20} />
          </Box>
        </Box>
        <Skeleton variant="text" width="100%" height={20} sx={{ mb: 1 }} />
        <Skeleton variant="text" width="80%" height={20} />
      </CardContent>
    </Card>
  );
}

// Skeleton for workflow cards
export function WorkflowCardSkeleton() {
  return (
    <Card sx={{ minWidth: 275, mb: 2 }}>
      <CardContent>
        <Skeleton variant="text" width="70%" height={28} sx={{ mb: 1 }} />
        <Skeleton variant="text" width="50%" height={20} sx={{ mb: 2 }} />
        <Skeleton variant="rectangular" width="100%" height={80} sx={{ mb: 2 }} />
        <Box display="flex" gap={1}>
          <Skeleton variant="rounded" width={60} height={24} />
          <Skeleton variant="rounded" width={60} height={24} />
        </Box>
      </CardContent>
    </Card>
  );
}

// Generic list skeleton
export function ListSkeleton({ 
  itemCount = 5, 
  itemHeight = 80, 
  itemWidth = '100%' 
}: { 
  itemCount?: number; 
  itemHeight?: number; 
  itemWidth?: string | number; 
}) {
  return (
    <Box>
      {Array.from({ length: itemCount }).map((_, index) => (
        <Skeleton
          key={index}
          variant="rectangular"
          width={itemWidth}
          height={itemHeight}
          sx={{ mb: 2 }}
        />
      ))}
    </Box>
  );
}

// Error state component
export function ErrorState({ 
  error, 
  onRetry 
}: { 
  error: Error | null; 
  onRetry?: () => void; 
}) {
  if (!error) return null;

  return (
    <Box
      display="flex"
      flexDirection="column"
      alignItems="center"
      justifyContent="center"
      minHeight="200px"
      gap={2}
      p={3}
    >
      <Typography variant="h6" color="error">
        Error Loading Data
      </Typography>
      <Typography variant="body2" color="text.secondary" textAlign="center">
        {error.message}
      </Typography>
      {onRetry && (
        <Skeleton variant="rounded" width={100} height={36} />
      )}
    </Box>
  );
}

// Empty state component
export function EmptyState({ 
  message = 'No data available', 
  description = 'There are no items to display at the moment.' 
}: { 
  message?: string; 
  description?: string; 
}) {
  return (
    <Box
      display="flex"
      flexDirection="column"
      alignItems="center"
      justifyContent="center"
      minHeight="200px"
      gap={2}
      p={3}
    >
      <Typography variant="h6" color="text.secondary">
        {message}
      </Typography>
      <Typography variant="body2" color="text.secondary" textAlign="center">
        {description}
      </Typography>
    </Box>
  );
}

// Skeleton for AIAgentDashboard pages
export function AIAgentDashboardSkeleton() {
  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' } }}>
      <PageHeaderSkeleton />
      <StatsRowSkeleton count={4} />
      <Card>
        <CardContent>
          <Skeleton variant="rounded" width="100%" height={280} sx={{ mb: 2 }} />
          <Box sx={{ display: 'flex', gap: 2 }}>
            <Skeleton variant="rounded" width={120} height={40} />
            <Skeleton variant="rounded" width={100} height={40} />
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
}

const operatorPageWidth = { width: '100%', maxWidth: { sm: '100%', md: '1700px' } } as const;

export function PageHeaderSkeleton({
  titleHeight = 40,
  titleWidth = '45%',
  subtitleWidth = '65%',
}: {
  titleHeight?: number;
  titleWidth?: number | string;
  subtitleWidth?: number | string;
} = {}) {
  return (
    <Box sx={{ mb: 3 }}>
      <Skeleton variant="text" width={titleWidth} height={titleHeight} sx={{ mb: 1 }} />
      <Skeleton variant="text" width={subtitleWidth} height={24} />
    </Box>
  );
}

export function StatsRowSkeleton({ count = 4 }: { count?: number }) {
  return (
    <Grid container spacing={3} sx={{ mb: 3 }}>
      {Array.from({ length: count }).map((_, index) => (
        <Grid key={index} size={{ xs: 12, sm: 6, lg: 3 }}>
          <Card>
            <CardContent>
              <Skeleton variant="text" width="55%" height={22} sx={{ mb: 1 }} />
              <Skeleton variant="text" width="35%" height={36} sx={{ mb: 1 }} />
              <Skeleton variant="rounded" height={48} />
            </CardContent>
          </Card>
        </Grid>
      ))}
    </Grid>
  );
}

export function FilterToolbarSkeleton() {
  return (
    <Box sx={{ mb: 3, display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
      <Skeleton variant="rounded" width={280} height={40} />
      <Skeleton variant="rounded" width={140} height={40} />
      <Skeleton variant="rounded" width={120} height={40} />
      <Skeleton variant="rounded" width={100} height={40} />
    </Box>
  );
}

export function KnowledgeSourceGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <Grid container spacing={3}>
      {Array.from({ length: count }).map((_, index) => (
        <Grid key={index} size={{ xs: 12, sm: 6, lg: 4 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
                <Skeleton variant="circular" width={40} height={40} />
                <Box sx={{ flex: 1 }}>
                  <Skeleton variant="text" width="70%" height={24} />
                  <Skeleton variant="text" width="45%" height={18} />
                </Box>
              </Box>
              <Skeleton variant="text" width="100%" />
              <Skeleton variant="text" width="80%" />
            </CardContent>
          </Card>
        </Grid>
      ))}
    </Grid>
  );
}

export function KnowledgeHubSkeleton() {
  return (
    <Box sx={operatorPageWidth}>
      <PageHeaderSkeleton titleHeight={28} />
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Skeleton variant="rounded" width="100%" height={56} />
        </CardContent>
      </Card>
      <StatsRowSkeleton />
      <FilterToolbarSkeleton />
      <KnowledgeSourceGridSkeleton />
    </Box>
  );
}

export function WorkflowHubSkeleton() {
  return (
    <Box sx={operatorPageWidth}>
      <PageHeaderSkeleton />
      <StatsRowSkeleton />
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, lg: 7 }}>
          <Card>
            <CardContent>
              <Skeleton variant="text" width="35%" height={28} sx={{ mb: 2 }} />
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} variant="rounded" height={72} sx={{ mb: 1.5 }} />
              ))}
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, lg: 5 }}>
          <Card>
            <CardContent>
              <Skeleton variant="text" width="40%" height={28} sx={{ mb: 2 }} />
              <Skeleton variant="rounded" width="100%" height={240} />
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}

export function WorkflowBuilderSkeleton() {
  return (
    <Box sx={operatorPageWidth}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
        <Box sx={{ flex: 1 }}>
          <PageHeaderSkeleton titleWidth="35%" />
        </Box>
        <Skeleton variant="rounded" width={140} height={36} />
      </Box>
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 4 }}>
          <Skeleton variant="rounded" width="100%" height={320} />
        </Grid>
        <Grid size={{ xs: 12, md: 8 }}>
          <Skeleton variant="rounded" width="100%" height={420} />
        </Grid>
      </Grid>
    </Box>
  );
}

export function SchedulesPageSkeleton() {
  return (
    <Box sx={operatorPageWidth}>
      <PageHeaderSkeleton />
      <Skeleton variant="rounded" width="100%" height={72} sx={{ mb: 2 }} />
      <Card>
        <CardContent sx={{ p: 0 }}>
          {Array.from({ length: 6 }).map((_, index) => (
            <Box key={index} sx={{ px: 2, py: 1.5, borderBottom: 1, borderColor: 'divider' }}>
              <Box sx={{ display: 'flex', gap: 2 }}>
                <Skeleton variant="text" width="25%" />
                <Skeleton variant="text" width="15%" />
                <Skeleton variant="text" width="15%" />
                <Skeleton variant="text" width="20%" />
              </Box>
            </Box>
          ))}
        </CardContent>
      </Card>
    </Box>
  );
}

export function SkillsPageSkeleton() {
  return (
    <Box sx={operatorPageWidth}>
      <PageHeaderSkeleton titleWidth="30%" subtitleWidth="55%" />
      <Skeleton variant="rounded" width="100%" height={56} sx={{ mb: 3 }} />
      <Grid container spacing={2}>
        {Array.from({ length: 6 }).map((_, index) => (
          <Grid key={index} size={{ xs: 12, sm: 6, md: 4 }}>
            <Skeleton variant="rounded" height={96} />
          </Grid>
        ))}
      </Grid>
    </Box>
  );
}

export function AgentDetailSkeleton() {
  return (
    <Box sx={operatorPageWidth}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
        <Box sx={{ flex: 1 }}>
          <PageHeaderSkeleton titleWidth="40%" />
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Skeleton variant="rounded" width={100} height={36} />
          <Skeleton variant="rounded" width={120} height={36} />
        </Box>
      </Box>
      <Skeleton variant="rounded" width="100%" height={48} sx={{ mb: 3 }} />
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 8 }}>
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton key={index} variant="rounded" height={56} sx={{ mb: 2 }} />
          ))}
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Skeleton variant="rounded" width="100%" height={280} />
        </Grid>
      </Grid>
    </Box>
  );
}

export function OverviewPageSkeleton() {
  return (
    <Box sx={operatorPageWidth}>
      <PageHeaderSkeleton />
      <StatsRowSkeleton />
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Card>
            <CardContent>
              <Skeleton variant="text" width="30%" height={28} sx={{ mb: 2 }} />
              <Skeleton variant="rounded" width="100%" height={280} />
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Card>
            <CardContent>
              <Skeleton variant="text" width="40%" height={28} sx={{ mb: 2 }} />
              {Array.from({ length: 5 }).map((_, index) => (
                <Skeleton key={index} variant="rounded" height={48} sx={{ mb: 1 }} />
              ))}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}

export function PlaygroundPageSkeleton() {
  return (
    <Box sx={operatorPageWidth}>
      <PageHeaderSkeleton />
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 4 }}>
          <Card>
            <CardContent>
              <Skeleton variant="text" width="30%" height={28} sx={{ mb: 2 }} />
              <Skeleton variant="rounded" width="100%" height={40} sx={{ mb: 2 }} />
              <Skeleton variant="text" width="80%" />
              <Skeleton variant="text" width="60%" sx={{ mt: 1 }} />
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 8 }}>
          <Card>
            <CardContent>
              <Skeleton variant="rounded" width="100%" height={420} />
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}

export function ConnectorsPageSkeleton() {
  return (
    <Box sx={operatorPageWidth}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
        <Box sx={{ flex: 1 }}>
          <PageHeaderSkeleton titleWidth="35%" />
        </Box>
        <Skeleton variant="rounded" width={180} height={36} />
      </Box>
      <Card>
        <CardContent sx={{ p: 0 }}>
          {Array.from({ length: 5 }).map((_, index) => (
            <Box key={index} sx={{ px: 2, py: 1.5, borderBottom: 1, borderColor: 'divider' }}>
              <Box sx={{ display: 'flex', gap: 2 }}>
                <Skeleton variant="text" width="25%" />
                <Skeleton variant="text" width="20%" />
                <Skeleton variant="text" width="15%" />
              </Box>
            </Box>
          ))}
        </CardContent>
      </Card>
    </Box>
  );
}

export function SettingsFormSkeleton({ fields = 4 }: { fields?: number }) {
  return (
    <Box sx={{ maxWidth: 560 }}>
      <PageHeaderSkeleton titleWidth="50%" subtitleWidth="80%" />
      {Array.from({ length: fields }).map((_, index) => (
        <Skeleton key={index} variant="rounded" height={56} sx={{ mb: 2 }} />
      ))}
      <Skeleton variant="rounded" width={120} height={40} />
    </Box>
  );
}

export function LoginPageSkeleton() {
  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'grey.50', py: 4 }}>
      <Box sx={{ maxWidth: 'lg', mx: 'auto', px: 2 }}>
        <Grid container spacing={4} alignItems="center">
          <Grid size={{ xs: 12, md: 6 }}>
            <Skeleton variant="rounded" width={120} height={40} sx={{ mb: 4 }} />
            <Skeleton variant="text" width="80%" height={48} sx={{ mb: 2 }} />
            <Skeleton variant="text" width="70%" height={32} sx={{ mb: 3 }} />
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} variant="rounded" height={32} sx={{ mb: 1.5 }} />
            ))}
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Card>
              <CardContent sx={{ p: 4 }}>
                <Skeleton variant="text" width="50%" height={36} sx={{ mb: 1, mx: 'auto' }} />
                <Skeleton variant="text" width="70%" height={20} sx={{ mb: 3, mx: 'auto' }} />
                <Skeleton variant="rounded" height={56} sx={{ mb: 2 }} />
                <Skeleton variant="rounded" height={56} sx={{ mb: 2 }} />
                <Skeleton variant="rounded" height={48} />
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Box>
    </Box>
  );
}
