'use client';

import React, { useEffect, useState } from 'react';
import { Box, Typography, Grid, Card, CardContent } from '@mui/material';
import {
  LoadingSpinner,
  ErrorState,
  EmptyState,
  WAAgent
} from '@/lib/db';

export default function ClientSideAgents() {
  const [agents, setAgents] = useState<WAAgent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    // Fetch data directly using the API
    const fetchAgents = async () => {
      try {
        const response = await fetch('/api/db/ops', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            operation: 'list',
            table: 'wa-agents',
          }),
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        if (result.success) {
          setAgents(result.data || []);
        } else {
          throw new Error(result.error || 'Failed to fetch agents');
        }
      } catch (err) {
        setError(err as Error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchAgents();
  }, []);

  if (isLoading) {
    return (
      <Box>
        <Typography variant="h6" gutterBottom>
          Client-Side Data Fetching (Direct API Call)
        </Typography>
        <Typography variant="body2" color="text.secondary" gutterBottom>
          Data fetched on the client side using direct API calls
        </Typography>
        <LoadingSpinner message="Loading agents..." />
      </Box>
    );
  }

  if (error) {
    return (
      <Box>
        <Typography variant="h6" gutterBottom>
          Client-Side Data Fetching (Direct API Call)
        </Typography>
        <Typography variant="body2" color="text.secondary" gutterBottom>
          Data fetched on the client side using direct API calls
        </Typography>
        <ErrorState error={error} onRetry={() => window.location.reload()} />
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h6" gutterBottom>
        Client-Side Data Fetching (Direct API Call)
      </Typography>
      <Typography variant="body2" color="text.secondary" gutterBottom>
        Data fetched on the client side using direct API calls
      </Typography>
      {agents.length === 0 ? (
        <EmptyState 
          message="No agents found" 
          description="No agents have been created yet." 
        />
      ) : (
        <Grid container spacing={2}>
          {agents.map((agent: WAAgent) => (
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
}
