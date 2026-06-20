// @ts-nocheck
'use client';

import * as React from 'react';
import { Suspense } from 'react';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import Chip from '@mui/material/Chip';
import Alert from '@mui/material/Alert';
import Skeleton from '@mui/material/Skeleton';
import Button from '@mui/material/Button';
import { useRouter, useSearchParams } from 'next/navigation';
import { LiveAgentPreview } from '@repo/ui/dashboard/ai-agent';
import { genticPlaygroundPage } from '@/cms/gentic-dashboard';
import { PlaygroundPageSkeleton } from '@/lib/ui/loading-states';
import { useAuth } from '@/contexts/AuthContext';
import { genticAdminFetch } from '@/lib/gentic/admin/knowledge-fetch';

type AgentOption = {
  id: string;
  name: string;
  status: string;
  configuration: Record<string, unknown> | null;
};

function PlaygroundInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const agentFromQuery = searchParams.get('agentId') ?? '';
  const { getAuthHeaders, loading: authLoading } = useAuth();
  const [agents, setAgents] = React.useState<AgentOption[]>([]);
  const [selectedId, setSelectedId] = React.useState(agentFromQuery);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (authLoading) return;
    const headers = getAuthHeaders();
    if (!headers.Authorization) {
      setLoading(false);
      return;
    }
    setLoading(true);
    genticAdminFetch<{ agents: AgentOption[] }>('/api/gentic/admin/agents', headers)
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
      .catch((e) => {
        setError(e instanceof Error ? e.message : 'Failed to load agents');
        setAgents([]);
      })
      .finally(() => setLoading(false));
  }, [authLoading, getAuthHeaders, agentFromQuery]);

  const selected = agents.find((a) => a.id === selectedId) ?? null;
  const config = selected?.configuration ?? {};
  const description =
    typeof config.description === 'string'
      ? config.description
      : typeof config.usageExplanation === 'string'
        ? config.usageExplanation
        : genticPlaygroundPage.defaultDescription;

  const handleAgentChange = (id: string) => {
    setSelectedId(id);
    const params = new URLSearchParams(searchParams.toString());
    if (id) params.set('agentId', id);
    else params.delete('agentId');
    router.replace(`/playground${params.toString() ? `?${params}` : ''}`);
  };

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' } }}>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          {genticPlaygroundPage.title}
        </Typography>
        <Typography variant="body1" color="text.secondary">
          {genticPlaygroundPage.subtitle}
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 4 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2 }}>
                Agent
              </Typography>
              {loading || authLoading ? (
                <Skeleton variant="rounded" height={40} />
              ) : (
                <FormControl fullWidth size="small" disabled={!agents.length}>
                  <InputLabel id="playground-agent-label">Agent</InputLabel>
                  <Select
                    labelId="playground-agent-label"
                    label="Agent"
                    value={selectedId}
                    onChange={(e) => handleAgentChange(e.target.value)}
                  >
                    {agents.map((a) => (
                      <MenuItem key={a.id} value={a.id}>
                        {a.name} ({a.status})
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              )}
              {selected && (
                <Box sx={{ mt: 2 }}>
                  <Chip label={selected.status} size="small" sx={{ mr: 1 }} />
                  <Chip label={selected.id} size="small" variant="outlined" />
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                    {description}
                  </Typography>
                  <Button
                    size="small"
                    sx={{ mt: 2 }}
                    onClick={() => router.push(`/agents/${selected.id}`)}
                  >
                    Open agent settings
                  </Button>
                </Box>
              )}
              {!loading && !agents.length && (
                <Alert severity="info" sx={{ mt: 2 }}>
                  {genticPlaygroundPage.emptyAgents}
                </Alert>
              )}
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 8 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                <Typography variant="h6">Live preview</Typography>
                {selectedId ? (
                  <Chip label={`Agent: ${selectedId}`} size="small" variant="outlined" />
                ) : null}
              </Box>
              {selected ? (
                <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                  <LiveAgentPreview
                    agentId={selected.id}
                    agentName={selected.name}
                    agentDescription={description}
                  />
                </Box>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  {genticPlaygroundPage.selectAgent}
                </Typography>
              )}
              <Alert severity="info" sx={{ mt: 2 }}>
                {genticPlaygroundPage.chatNote}
              </Alert>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}

export default function PlaygroundClient() {
  return (
    <Suspense fallback={<PlaygroundPageSkeleton />}>
      <PlaygroundInner />
    </Suspense>
  );
}
