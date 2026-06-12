"use client";

import * as React from 'react';
import { Alert, Button, Skeleton, Stack } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { PageHeader } from '@repo/ui/dashboard';
import { useAuth } from '@/contexts/AuthContext';
import { adminAgentsListPath, adminFetch } from '@/lib/admin/admin-fetch';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AgentsGrid, type AgentRow } from '@/components/operator/AgentsGrid';

export default function AgentsListPage() {
  const { user, loading: authLoading, getAuthHeaders, checkSession } = useAuth();
  const searchParams = useSearchParams();
  const activeTenantId = user?.tenantId ?? '';
  const [agents, setAgents] = React.useState<AgentRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const createdAgentId = searchParams.get('created');

  React.useEffect(() => {
    if (createdAgentId && !authLoading) {
      void checkSession();
    }
  }, [createdAgentId, authLoading, checkSession]);

  React.useEffect(() => {
    if (authLoading) {
      return;
    }
    if (!user) {
      setLoading(false);
      setLoadError('Your session has expired. Sign in again to view agents.');
      return;
    }
    const headers = getAuthHeaders();
    if (!headers.Authorization) {
      setLoading(false);
      setLoadError('Your session has expired. Sign in again to view agents.');
      return;
    }
    setLoading(true);
    setLoadError(null);
    adminFetch<{ agents: AgentRow[] }>(adminAgentsListPath(user.tenantId), headers)
      .then((data) => setAgents(data.agents ?? []))
      .catch((e) => {
        setAgents([]);
        setLoadError(e instanceof Error ? e.message : 'Failed to load agents');
      })
      .finally(() => setLoading(false));
  }, [authLoading, user, getAuthHeaders, activeTenantId, createdAgentId]);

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

      {createdAgentId && (
        <Alert severity="success" sx={{ mb: 2 }}>
          Agent <strong>{createdAgentId}</strong> was created successfully.
        </Alert>
      )}
      {loadError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {loadError}
        </Alert>
      )}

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
