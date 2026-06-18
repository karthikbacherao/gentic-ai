'use client';

import * as React from 'react';
import { Box, Typography } from '@mui/material';
import { useAuth } from '@/contexts/AuthContext';
import { parseJsonResponse } from '@/lib/gentic/admin/fetch-json';
import { AgentsGridSkeleton } from '@/lib/ui/loading-states';
import AgentsClient from './agents-client';

type AskbAgentRow = {
  id: string;
  name: string;
  type: string;
  status: string;
  configuration: Record<string, unknown> | null;
  knowledgeSourceIds: string[];
  createdAt: string;
  updatedAt: string;
};

function mapAgent(row: AskbAgentRow) {
  const config = row.configuration && typeof row.configuration === 'object' ? row.configuration : {};
  const description =
    typeof config.description === 'string'
      ? config.description
      : typeof config.usageExplanation === 'string'
        ? config.usageExplanation
        : '';
  const tags = Array.isArray(config.tags)
    ? config.tags.filter((t): t is string => typeof t === 'string')
    : [];

  return {
    id: row.id,
    name: row.name,
    description,
    type: row.type || 'general',
    status: row.status,
    tags,
    conversations: 0,
    satisfaction: 0,
    lastActive: row.updatedAt,
  };
}

export default function AgentsApiLoader() {
  const { getAuthHeaders, loading: authLoading } = useAuth();
  const [data, setData] = React.useState<React.ComponentProps<typeof AgentsClient>['data'] | null>(
    null,
  );
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (authLoading) return;

    let cancelled = false;

    async function load() {
      try {
        const res = await fetch('/api/gentic/admin/agents', {
          headers: getAuthHeaders(),
        });
        const json = await parseJsonResponse<{ agents: AskbAgentRow[]; error?: string }>(res);
        if (!res.ok) {
          throw new Error(json.error ?? 'Failed to load agents');
        }

        const agents = (json.agents as AskbAgentRow[]).map(mapAgent);
        const activeAgents = agents.filter((a) => a.status === 'active').length;
        const draftAgents = agents.filter((a) => a.status === 'draft').length;

        if (!cancelled) {
          setData({
            stats: {
              totalAgents: agents.length,
              activeAgents,
              draftAgents,
              totalConversations: 0,
              avgResponseTime: 0,
              satisfactionRate: 0,
              monthlyGrowth: 0,
            },
            agents,
            totalCount: agents.length,
            hasMore: false,
            categories: ['All Categories'],
            statuses: ['All Status', 'Active', 'Draft', 'Inactive'],
            types: ['All Types', ...Array.from(new Set(agents.map((a) => a.type)))],
          });
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load agents');
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [authLoading, getAuthHeaders]);

  if (authLoading || (!data && !error)) {
    return <AgentsGridSkeleton />;
  }

  if (error || !data) {
    return (
      <Box>
        <Typography variant="h6" color="error">
          Error loading agents
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {error}
        </Typography>
      </Box>
    );
  }

  return <AgentsClient data={data} />;
}
