"use client";

import * as React from 'react';
import {
  Alert,
  Box,
  Chip,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { PageHeader } from '@repo/ui/dashboard';

type AskableAgent = {
  id: string;
  name?: string;
  type?: string;
};

type ActivityLog = {
  id: string;
  agentId: string;
  userId?: string;
  eventType: string;
  sessionId?: string;
  createdAt: string;
  source?: 'db' | 'stub';
};

type SchedulerLog = {
  id: string;
  agentId: string;
  userId?: string;
  scheduleType?: string;
  status: string;
  runAt?: string;
  createdAt: string;
  source?: 'db' | 'stub';
};

const STUB_ACTIVITY_LOGS: ActivityLog[] = [
  {
    id: `stub-act-1`,
    agentId: `local-agent`,
    userId: `user-123`,
    eventType: `conversation_started`,
    sessionId: `sess-001`,
    createdAt: new Date().toISOString(),
    source: `stub`,
  },
  {
    id: `stub-act-2`,
    agentId: `local-agent`,
    userId: `user-456`,
    eventType: `tool_call_executed`,
    sessionId: `sess-002`,
    createdAt: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
    source: `stub`,
  },
];

const STUB_SCHEDULER_LOGS: SchedulerLog[] = [
  {
    id: `stub-sch-1`,
    agentId: `local-agent`,
    userId: `user-123`,
    scheduleType: `cron`,
    status: `scheduled`,
    runAt: new Date(Date.now() + 1000 * 60 * 10).toISOString(),
    createdAt: new Date().toISOString(),
    source: `stub`,
  },
  {
    id: `stub-sch-2`,
    agentId: `local-agent`,
    userId: `user-456`,
    scheduleType: `one_time`,
    status: `completed`,
    runAt: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
    createdAt: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
    source: `stub`,
  },
];

function safeDate(value?: string): string {
  if (!value) return `-`;
  const d = new Date(value);
  return Number.isNaN(d.valueOf()) ? value : d.toLocaleString();
}

type PageProps = {
  params: Promise<{ 'agent-id': string }>;
};

export default function AdminLogsByAgentPage({ params }: PageProps) {
  const [initialAgentId, setInitialAgentId] = React.useState(`all`);
  const [agents, setAgents] = React.useState<AskableAgent[]>([]);
  const [selectedAgentId, setSelectedAgentId] = React.useState<string>(`all`);
  const [userIdFilter, setUserIdFilter] = React.useState(``);
  const [activityLogs, setActivityLogs] = React.useState<ActivityLog[]>([]);
  const [schedulerLogs, setSchedulerLogs] = React.useState<SchedulerLog[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [dbUnavailable, setDbUnavailable] = React.useState(false);

  React.useEffect(() => {
    (async () => {
      const resolved = await params;
      const fromPath = resolved['agent-id'] || 'all';
      setInitialAgentId(fromPath);
      setSelectedAgentId(fromPath);
    })();
  }, [params]);

  const loadAgents = React.useCallback(async () => {
    try {
      const response = await fetch(`/api/admin/agents`, { cache: `no-store` });
      const payload = await response.json();
      if (!response.ok || !payload?.success) {
        throw new Error(payload?.error || `Failed to load agents`);
      }
      const rows = Array.isArray(payload.data) ? (payload.data as AskableAgent[]) : [];
      const list = rows.length > 0 ? rows : [{ id: `local-agent`, name: `Local Demo Agent` }];
      setAgents(list);
      setSelectedAgentId((prev) => prev || initialAgentId || list[0].id);
    } catch {
      setAgents([{ id: `local-agent`, name: `Local Demo Agent` }]);
      setSelectedAgentId((prev) => prev || `local-agent`);
    }
  }, [initialAgentId]);

  const loadLogs = React.useCallback(async () => {
    setLoading(true);
    try {
      const query = userIdFilter.trim()
        ? `?userId=${encodeURIComponent(userIdFilter.trim())}`
        : ``;
      const response = await fetch(
        `/api/admin/logs/${selectedAgentId || `all`}${query}`,
        { cache: `no-store` }
      );
      const payload = await response.json();
      if (!response.ok || !payload?.success) {
        throw new Error(payload?.error || `Failed to load logs`);
      }

      const activityRows = Array.isArray(payload?.data?.activity)
        ? (payload.data.activity as ActivityLog[])
        : [];
      const schedulerRows = Array.isArray(payload?.data?.scheduler)
        ? (payload.data.scheduler as SchedulerLog[])
        : [];

      setDbUnavailable(false);
      setActivityLogs(
        activityRows.length > 0
          ? activityRows.map((row) => ({ ...row, source: `db` }))
          : STUB_ACTIVITY_LOGS
      );
      setSchedulerLogs(
        schedulerRows.length > 0
          ? schedulerRows.map((row) => ({ ...row, source: `db` }))
          : STUB_SCHEDULER_LOGS
      );
    } catch {
      setDbUnavailable(true);
      setActivityLogs(STUB_ACTIVITY_LOGS);
      setSchedulerLogs(STUB_SCHEDULER_LOGS);
    } finally {
      setLoading(false);
    }
  }, [selectedAgentId, userIdFilter]);

  React.useEffect(() => {
    loadAgents();
  }, [loadAgents]);

  React.useEffect(() => {
    if (!selectedAgentId) {
      return;
    }
    loadLogs();
  }, [loadLogs, selectedAgentId]);

  return (
    <Box sx={{ px: { xs: 2, md: 3 }, pb: 2 }}>
      <PageHeader
        title="Activity and Scheduler Logs"
        subtitle="View logs for all users or filter by user ID."
      />

      <Stack spacing={2}>
        {dbUnavailable && (
          <Alert severity="warning">
            DB-backed logs are unavailable. Showing stub log data.
          </Alert>
        )}
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Stack
            direction={{ xs: `column`, md: `row` }}
            spacing={2}
            useFlexGap
            flexWrap={`wrap`}
          >
            <TextField
              select
              label="Agent"
              value={selectedAgentId}
              onChange={(event) => setSelectedAgentId(event.target.value)}
              sx={{ minWidth: 260 }}
            >
              <MenuItem value="all">All agents</MenuItem>
              {agents.map((agent) => (
                <MenuItem key={agent.id} value={agent.id}>
                  {agent.name || agent.id}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="User ID filter"
              value={userIdFilter}
              onChange={(event) => setUserIdFilter(event.target.value)}
              placeholder="Optional: user-123"
              sx={{ minWidth: 260 }}
            />
            <Chip
              label={loading ? `Loading…` : `Refreshed`}
              color={loading ? `warning` : `success`}
              size="small"
            />
          </Stack>
        </Paper>

        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="h6" sx={{ mb: 1 }}>
            Activity logs
          </Typography>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Time</TableCell>
                <TableCell>Agent</TableCell>
                <TableCell>User</TableCell>
                <TableCell>Event</TableCell>
                <TableCell>Session</TableCell>
                <TableCell>Source</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {activityLogs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell>{safeDate(log.createdAt)}</TableCell>
                  <TableCell>{log.agentId}</TableCell>
                  <TableCell>{log.userId || `-`}</TableCell>
                  <TableCell>{log.eventType}</TableCell>
                  <TableCell>{log.sessionId || `-`}</TableCell>
                  <TableCell>{log.source || `db`}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Paper>

        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="h6" sx={{ mb: 1 }}>
            Scheduler logs
          </Typography>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Time</TableCell>
                <TableCell>Agent</TableCell>
                <TableCell>User</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Schedule type</TableCell>
                <TableCell>Run at</TableCell>
                <TableCell>Source</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {schedulerLogs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell>{safeDate(log.createdAt)}</TableCell>
                  <TableCell>{log.agentId}</TableCell>
                  <TableCell>{log.userId || `-`}</TableCell>
                  <TableCell>{log.status}</TableCell>
                  <TableCell>{log.scheduleType || `-`}</TableCell>
                  <TableCell>{safeDate(log.runAt)}</TableCell>
                  <TableCell>{log.source || `db`}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Paper>
      </Stack>
    </Box>
  );
}

