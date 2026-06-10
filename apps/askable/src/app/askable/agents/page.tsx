"use client";

import * as React from 'react';
import { Button, Skeleton, Stack } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { PageHeader } from '@repo/ui/dashboard';
import { useAuth } from '@/contexts/AuthContext';
import { adminFetch } from '@/lib/admin/admin-fetch';
import Link from 'next/link';
import { AgentsGrid, type AgentRow } from '@/components/operator/AgentsGrid';

export default function AgentsListPage() {
  const { user, getAuthHeaders } = useAuth();
  const activeTenantId = user?.tenantId ?? '';
  const [agents, setAgents] = React.useState<AgentRow[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const headers = getAuthHeaders();
    if (!headers.Authorization) {
      setLoading(false);
      return;
    }
    setLoading(true);
    adminFetch<{ agents: AgentRow[] }>('/api/askable/admin/agents', headers)
      .then((data) => setAgents(data.agents ?? []))
      .catch(() => setAgents([]))
      .finally(() => setLoading(false));
  }, [getAuthHeaders, activeTenantId]);

  return (
    <>
      <PageHeader
        title="Agents"
        subtitle="Voice agents configured for your tenant."
        actionButton={
          <Button
            component={Link}
            href="/askable/agent/create"
            variant="contained"
            startIcon={<AddIcon />}
          >
            Create agent
          </Button>
        }
      />

      {loading ? (
        <Stack spacing={1}>
          <Skeleton variant="rounded" height={48} />
          <Skeleton variant="rounded" height={400} />
        </Stack>
      ) : (
        <AgentsGrid
          agents={agents}
          emptyMessage={
            <>
              No agents yet. <Link href="/askable/agent/create">Create your first agent</Link>
            </>
          }
        />
      )}
    </>
  );
}
