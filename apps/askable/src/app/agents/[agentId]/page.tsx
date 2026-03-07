'use client';

import React from 'react';
import Script from 'next/script';
import {
  Box,
  Container,
  Typography,
  Paper,
  Stack,
  Skeleton,
  Alert,
  Chip,
  List,
  ListItem,
  ListItemText,
} from '@mui/material';

const POLL_LEADS_MS = 10000;

export default function AgentPage({ params }: { params: Promise<{ agentId: string }> }) {
  const [resolvedId, setResolvedId] = React.useState<string | null>(null);
  const [agent, setAgent] = React.useState<{
    id: string;
    name: string;
    type: string;
    status: string;
    configuration?: Record<string, unknown>;
  } | null>(null);
  const [leadsData, setLeadsData] = React.useState<{
    completed: Array<{
      sessionId: string;
      summary?: string;
      timestamp: number;
      duration?: number;
      visitorId?: string;
      phoneNumber?: string;
      conversationType?: string;
      _live: false;
    }>;
    live: Array<{
      sessionId: string;
      collectedData: Record<string, unknown>;
      timestamp: number;
      _live: true;
    }>;
  }>({ completed: [], live: [] });
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    Promise.resolve(params).then((p) => {
      const id = (p as { agentId?: string }).agentId ?? null;
      if (!cancelled) setResolvedId(id);
    });
    return () => {
      cancelled = true;
    };
  }, [params]);

  const agentId = resolvedId;

  React.useEffect(() => {
    if (!agentId) {
      setLoading(false);
      return;
    }

    const fetchAgent = async () => {
      try {
        const res = await fetch(`/api/agents/${agentId}`);
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          setError(data.error || `Failed to load agent (${res.status})`);
          setAgent(null);
          return;
        }
        const data = await res.json();
        setAgent(data.data ?? null);
        setError(null);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to load agent');
        setAgent(null);
      } finally {
        setLoading(false);
      }
    };

    fetchAgent();
  }, [agentId]);

  React.useEffect(() => {
    if (!agentId || agent?.type !== 'leads-qual') return;

    const fetchLeads = async () => {
      try {
        const res = await fetch(`/api/agents/${agentId}/leads?limit=30`);
        if (!res.ok) return;
        const json = await res.json();
        const d = json.data ?? {};
        setLeadsData({
          completed: Array.isArray(d.completed) ? d.completed : [],
          live: Array.isArray(d.live) ? d.live : [],
        });
      } catch {
        // ignore
      }
    };

    fetchLeads();
    const interval = setInterval(fetchLeads, POLL_LEADS_MS);
    return () => clearInterval(interval);
  }, [agentId, agent?.type]);

  const config = agent?.configuration as Record<string, unknown> | undefined;
  const category = config?.category as string | undefined;
  const industry = config?.industry as string | undefined;
  const isLeadsQual = agent?.type === 'leads-qual';

  if (resolvedId === null && !loading) {
    return (
      <Container sx={{ py: 4 }}>
        <Alert severity="info">Missing agent ID.</Alert>
      </Container>
    );
  }
  if (!agentId) {
    return (
      <Container sx={{ py: 4 }}>
        <Skeleton variant="rectangular" height={200} />
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={3}>
        <Box sx={{ flex: '1 1 60%', minWidth: 0 }}>
          <Paper sx={{ p: 3, mb: 3 }}>
            {loading && (
              <>
                <Skeleton variant="text" width="60%" height={32} />
                <Skeleton variant="text" width="40%" height={24} sx={{ mt: 1 }} />
              </>
            )}
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
            {agent && !loading && (
              <>
                <Stack direction="row" alignItems="center" spacing={2} flexWrap="wrap">
                  <Typography variant="h5">{agent.name}</Typography>
                  <Chip label={agent.type} size="small" color="primary" variant="outlined" />
                  {agent.status !== 'active' && <Chip label={agent.status} size="small" />}
                  {industry && <Chip label={industry} size="small" variant="outlined" />}
                  {category && <Chip label={category} size="small" variant="outlined" />}
                </Stack>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                  Agent ID: {agent.id}
                </Typography>
              </>
            )}
          </Paper>

          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>Embedded Agent</Typography>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              Use the voice widget below to interact with this agent. Site ID: <strong>{agentId}</strong>
            </Typography>
            <Box
              id={`agent-embed-${agentId}`}
              sx={{
                minHeight: 200,
                border: '1px dashed',
                borderColor: 'divider',
                borderRadius: 2,
                p: 2,
              }}
            >
              {agent && (
                <Script
                  src={`/versions/v0.1.2/askable-ws.js?v=${Date.now()}`}
                  data-site-id={agentId}
                  data-widget-type="ws"
                  data-api-base-url={typeof window !== 'undefined' ? window.location.origin : ''}
                  strategy="afterInteractive"
                />
              )}
            </Box>
          </Paper>
        </Box>

        <Box sx={{ flex: '1 1 40%', minWidth: 0 }}>
          {isLeadsQual && (
            <Paper sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom>Leads & qualification</Typography>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Live collected data appears here during the conversation; completed summaries appear after the conversation ends.
              </Typography>
              {leadsData.live.length === 0 && leadsData.completed.length === 0 ? (
                <Typography variant="body2" color="text.secondary">No leads yet. Start a conversation with the agent to see live data and tool calls here.</Typography>
              ) : (
                <List dense disablePadding>
                  {leadsData.live.slice(0, 10).map((lead) => (
                    <ListItem key={`live-${lead.sessionId}`} divider sx={{ flexDirection: 'column', alignItems: 'stretch', bgcolor: 'action.hover' }}>
                      <ListItemText
                        primary={
                          <Stack direction="row" alignItems="center" spacing={1}>
                            <Chip label="Live" size="small" color="primary" />
                            <span>{lead.sessionId}</span>
                          </Stack>
                        }
                        secondary={new Date(lead.timestamp).toLocaleString()}
                      />
                      <Typography variant="body2" component="pre" sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontSize: '0.8rem', mt: 0.5 }}>
                        {JSON.stringify(lead.collectedData, null, 2)}
                      </Typography>
                    </ListItem>
                  ))}
                  {leadsData.completed.slice(0, 15).map((lead) => (
                    <ListItem key={`done-${lead.sessionId}`} divider sx={{ flexDirection: 'column', alignItems: 'stretch' }}>
                      <ListItemText
                        primary={lead.visitorId || lead.phoneNumber || lead.sessionId}
                        secondary={new Date(lead.timestamp).toLocaleString()}
                      />
                      <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                        {lead.summary?.slice(0, 200)}{lead.summary && lead.summary.length > 200 ? '…' : ''}
                      </Typography>
                    </ListItem>
                  ))}
                </List>
              )}
            </Paper>
          )}
          {agent && !isLeadsQual && (
            <Paper sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom>Agent details</Typography>
              <Typography variant="body2" color="text.secondary">
                This agent type does not use the leads panel. Configure a LeadsQual agent to see leads and qualification state here.
              </Typography>
            </Paper>
          )}
        </Box>
      </Stack>
    </Container>
  );
}
