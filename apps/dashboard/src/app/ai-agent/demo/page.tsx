// Demo page showcasing data fetching patterns
// This demonstrates both server-side and client-side data fetching

import React, { Suspense } from 'react';
import { Box, Typography, Grid, Card, CardContent } from '@mui/material';
import { 
  db, 
  waAgents, 
  LoadingSpinner, 
  AgentCardSkeleton, 
  ErrorState, 
  EmptyState,
  WAAgent 
} from '@/lib/db';

// Import client components
import ClientSideAgents from './components/ClientSideAgents';
import SWRHooksDemo from './components/SWRHooksDemo';

// Server Component - Data fetched on server
async function ServerSideAgents() {
  try {
    // This implements the exact pattern requested: db.select().from(table)
    const allAgents = await db.select().from('wa-agents').all();
    
    return (
      <Box>
        <Typography variant="h6" gutterBottom>
          Server-Side Data Fetching
        </Typography>
        <Typography variant="body2" color="text.secondary" gutterBottom>
          Data fetched on the server using: db.select().from('wa-agents').all()
        </Typography>
        
        {allAgents.length === 0 ? (
          <EmptyState 
            message="No agents found" 
            description="No agents have been created yet." 
          />
        ) : (
          <Grid container spacing={2}>
            {allAgents.map((agent: WAAgent) => (
              <Grid size={{ xs: 12, sm: 6, md: 4 }} key={agent.id}>
                <Card>
                  <CardContent>
                    <Typography variant="h6">{agent.name}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {agent.description}
                    </Typography>
                    <Typography variant="caption" color="primary">
                      Type: {agent.type}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}
      </Box>
    );
  } catch (error) {
    console.error('Server-side data fetching error:', error);
    return (
      <Box>
        <Typography variant="h6" gutterBottom>
          Server-Side Data Fetching
        </Typography>
        <ErrorState error={error as Error} onRetry={() => window.location.reload()} />
      </Box>
    );
  }
}

// Main demo page component
export default async function DemoPage() {
  return (
    <Box p={3}>
      <Typography variant="h4" gutterBottom>
        Website Agent Data Fetching Demo
      </Typography>
      <Typography variant="body1" color="text.secondary" paragraph>
        This page demonstrates different data fetching patterns for the Website Agent dashboard.
      </Typography>

      <Box mb={4}>
        <Suspense fallback={<LoadingSpinner message="Loading server-side data..." />}>
          <ServerSideAgents />
        </Suspense>
      </Box>

      <Box mb={4}>
        <ClientSideAgents />
      </Box>

      <Box mb={4}>
        <SWRHooksDemo />
      </Box>
    </Box>
  );
}
