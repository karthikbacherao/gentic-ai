'use client';

import React, { useState, useEffect } from 'react';
import { Box, Typography, Grid, Card, CardContent, Button } from '@mui/material';
import { 
  LoadingSpinner, 
  AgentCardSkeleton, 
  ErrorState, 
  EmptyState,
  WAAgent 
} from '@/lib/db';

// Client Component - Data fetched using SWR hooks
export default function SWRHooksDemo() {
  const [agents, setAgents] = useState<WAAgent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [isCreating, setIsCreating] = useState(false);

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

  const handleCreateAgent = async () => {
    setIsCreating(true);
    try {
      const response = await fetch('/api/db/ops', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          operation: 'create',
          table: 'wa-agents',
          data: {
            name: 'New Demo Agent',
            description: 'A demo agent created via SWR hooks',
            type: 'customer-support',
            status: 'draft',
            configuration: {
              personality: 'Friendly and helpful',
              tone: 'professional',
              language: 'en',
              responseStyle: 'conversational'
            },
            knowledgeSourceIds: [],
            workflowIds: [],
            deploymentSettings: {
              isActive: false,
              autoRespond: true,
              responseDelay: 1000
            },
            performanceMetrics: {
              totalConversations: 0,
              averageResponseTime: 0,
              satisfactionScore: 0
            }
          }
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`HTTP error! status: ${response.status} - ${errorData.error || 'Unknown error'}`);
      }

      const result = await response.json();
      if (result.success) {
        // Refresh the agents list
        const refreshResponse = await fetch('/api/db/ops', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            operation: 'list',
            table: 'wa-agents',
          }),
        });

        if (refreshResponse.ok) {
          const refreshResult = await refreshResponse.json();
          if (refreshResult.success) {
            setAgents(refreshResult.data || []);
          }
        }
      } else {
        throw new Error(result.error || 'Failed to create agent');
      }
    } catch (error) {
      console.error('Failed to create agent:', error);
      setError(error instanceof Error ? error : new Error('Unknown error'));
    } finally {
      setIsCreating(false);
    }
  };

  if (isLoading) {
    return (
      <Box>
        <Typography variant="h6" gutterBottom>
          SWR Hooks Data Fetching
        </Typography>
        <Typography variant="body2" color="text.secondary" gutterBottom>
          Data fetched using SWR hooks with loading states
        </Typography>
        <Grid container spacing={2}>
          {Array.from({ length: 3 }).map((_, index) => (
            <Grid size={{ xs: 12, sm: 6, md: 4 }} key={index}>
              <AgentCardSkeleton />
            </Grid>
          ))}
        </Grid>
      </Box>
    );
  }

  if (error) {
    return (
      <Box>
        <Typography variant="h6" gutterBottom>
          SWR Hooks Data Fetching
        </Typography>
        <Typography variant="body2" color="text.secondary" gutterBottom>
          Error loading data
        </Typography>
        <ErrorState error={error} onRetry={() => window.location.reload()} />
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h6" gutterBottom>
        SWR Hooks Data Fetching
      </Typography>
      <Typography variant="body2" color="text.secondary" gutterBottom>
        Data fetched using SWR hooks with loading states
      </Typography>
      
      <Box mb={2}>
        <Button 
          variant="contained" 
          onClick={handleCreateAgent}
          disabled={isCreating}
        >
          {isCreating ? 'Creating...' : 'Create Demo Agent'}
        </Button>
      </Box>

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
                    Type: {agent.type} | Status: {agent.status}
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
