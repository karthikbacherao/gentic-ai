"use client";

import * as React from 'react';
import {
  Alert,
  Box,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material';
import { PageHeader } from '@repo/ui/dashboard';
import { useAuth } from '@/contexts/AuthContext';
import { adminAgentsListPath, adminFetch } from '@/lib/admin/admin-fetch';
import { PlaygroundPageClient } from '@/app/playground/[agentId]/PlaygroundPageClient';
import { useSearchParams } from 'next/navigation';

type AgentOption = { id: string; name: string; status: string };

export function DashboardPlayground() {
  const { user, loading: authLoading, getAuthHeaders } = useAuth();
  const activeTenantId = user?.tenantId ?? '';
  const searchParams = useSearchParams();
  const agentFromQuery = searchParams.get('agentId') ?? '';

  const [agents, setAgents] = React.useState<AgentOption[]>([]);
  const [selectedId, setSelectedId] = React.useState(agentFromQuery);
  const [loading, setLoading] = React.useState(true);

  const showLoading = authLoading || loading;

  React.useEffect(() => {
    if (authLoading) {
      return;
    }
    if (!user) {
      setLoading(false);
      return;
    }
    const headers = getAuthHeaders();
    if (!headers.Authorization) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setSelectedId(agentFromQuery);
    adminFetch<{ agents: AgentOption[] }>(adminAgentsListPath(user.tenantId), headers)
      .then((data) => {
        const list = data.agents ?? [];
        setAgents(list);
        if (agentFromQuery && list.some((a) => a.id === agentFromQuery)) {
          setSelectedId(agentFromQuery);
        } else if (list.length === 1) {
          setSelectedId(list[0].id);
        } else {
          setSelectedId('');
        }
      })
      .catch(() => {
        setAgents([]);
        setSelectedId('');
      })
      .finally(() => setLoading(false));
  }, [authLoading, user, getAuthHeaders, agentFromQuery, activeTenantId]);

  return (
    <>
      <PageHeader
        title="Playground"
        subtitle="Test voice agents with live session controls before deploying to your site."
      />

      <Stack spacing={2} sx={{ mb: 2, maxWidth: 480 }}>
        {showLoading ? (
          <Skeleton variant="rounded" height={40} />
        ) : (
          <FormControl fullWidth size="small" disabled={!agents.length}>
            <InputLabel id="playground-agent-select">Agent</InputLabel>
            <Select
              labelId="playground-agent-select"
              label="Agent"
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
            >
              {agents.map((a) => (
                <MenuItem key={a.id} value={a.id}>
                  {a.name} ({a.id})
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        )}
      </Stack>

      {showLoading ? (
        <Stack spacing={2}>
          <Skeleton variant="rounded" height={64} />
          <Skeleton variant="rounded" height={420} />
        </Stack>
      ) : (
        <>
          {!agents.length && (
            <Alert severity="info">
              Create an agent first, then return here to test it in the voice playground.
            </Alert>
          )}

          {agents.length > 0 && !selectedId && (
            <Typography variant="body2" color="text.secondary">
              Select an agent above to open the playground.
            </Typography>
          )}

          {selectedId ? (
            <Box
              sx={{
                mx: -3,
                mt: 1,
                '& > div': { minHeight: 'auto !important' },
              }}
            >
              <PlaygroundPageClient routeAgentId={selectedId} embedded />
            </Box>
          ) : null}
        </>
      )}
    </>
  );
}
