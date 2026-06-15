"use client";

/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module askable/components/operator/SchedulesPage
 *
 * Wave 3 (P1X-1e): operator view of durable {@link AskbTaskSchedule} rows + WM links.
 */

import * as React from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Link,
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
import CancelIcon from '@mui/icons-material/Cancel';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { PageHeader } from '@repo/ui/dashboard';
import { useAuth } from '@/contexts/AuthContext';
import { askableSchedulesPage } from '@/cms/askable-dashboard';
import { adminFetch } from '@/lib/admin/admin-fetch';

type TaskScheduleRow = {
  id: string;
  agentId?: string | null;
  workflowDefinitionKey: string;
  workflowDefinitionVersion: string;
  scheduleKind: string;
  cronExpression?: string | null;
  runAt?: string | null;
  timeZone: string;
  status: string;
  nextRunAt?: string | null;
  lastRunAt?: string | null;
  lastRunInstanceId?: string | null;
  taskDescription?: string | null;
  dashboardUrl?: string | null;
  createdAt: string;
};

function formatWhen(value?: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleString();
}

export function SchedulesPage() {
  const { getAuthHeaders } = useAuth();
  const [schedules, setSchedules] = React.useState<TaskScheduleRow[]>([]);
  const [statusFilter, setStatusFilter] = React.useState('ACTIVE');
  const [loading, setLoading] = React.useState(true);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [message, setMessage] = React.useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const refresh = React.useCallback(async () => {
    setLoading(true);
    try {
      const qs = statusFilter ? `?status=${encodeURIComponent(statusFilter)}` : '';
      const json = await adminFetch<{ schedules: TaskScheduleRow[] }>(
        `/api/askable/admin/schedules${qs}`,
        getAuthHeaders(),
      );
      setSchedules(json.schedules ?? []);
    } catch (error) {
      setMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'Failed to load schedules',
      });
    } finally {
      setLoading(false);
    }
  }, [getAuthHeaders, statusFilter]);

  React.useEffect(() => {
    refresh();
  }, [refresh]);

  const cancelSchedule = async (scheduleId: string) => {
    setBusyId(scheduleId);
    setMessage(null);
    try {
      await adminFetch(
        `/api/askable/admin/schedules/${encodeURIComponent(scheduleId)}`,
        getAuthHeaders(),
        { method: 'PATCH', body: JSON.stringify({ action: 'cancel' }) },
      );
      setMessage({ type: 'success', text: 'Schedule cancelled.' });
      await refresh();
    } catch (error) {
      setMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'Cancel failed',
      });
    } finally {
      setBusyId(null);
    }
  };

  const runNow = async (scheduleId: string) => {
    setBusyId(scheduleId);
    setMessage(null);
    try {
      const json = await adminFetch<{ dashboardUrl?: string | null }>(
        `/api/askable/admin/schedules/${encodeURIComponent(scheduleId)}/run-now`,
        getAuthHeaders(),
        { method: 'POST' },
      );
      setMessage({
        type: 'success',
        text: json.dashboardUrl
          ? 'Workflow started — open Workflow Manager to observe.'
          : 'Workflow instance started.',
      });
      await refresh();
    } catch (error) {
      setMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'Run now failed',
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Box sx={{ px: { xs: 2, md: 3 }, pb: 3 }}>
      <PageHeader title={askableSchedulesPage.title} subtitle={askableSchedulesPage.subtitle} />
      <Stack spacing={2}>
        {message && (
          <Alert severity={message.type} onClose={() => setMessage(null)}>
            {message.text}
          </Alert>
        )}
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="center">
            <TextField
              select
              label="Status"
              size="small"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              sx={{ minWidth: 180 }}
            >
              <MenuItem value="">All</MenuItem>
              <MenuItem value="ACTIVE">Active</MenuItem>
              <MenuItem value="COMPLETED">Completed</MenuItem>
              <MenuItem value="CANCELLED">Cancelled</MenuItem>
              <MenuItem value="FAILED">Failed</MenuItem>
            </TextField>
            <Chip label={loading ? 'Loading…' : `${schedules.length} schedules`} size="small" />
            <Button onClick={refresh} disabled={loading}>
              Refresh
            </Button>
          </Stack>
        </Paper>
        <Paper variant="outlined" sx={{ overflowX: 'auto' }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Workflow</TableCell>
                <TableCell>Kind</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Next run</TableCell>
                <TableCell>Last run</TableCell>
                <TableCell>Agent</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {schedules.length === 0 && !loading ? (
                <TableRow>
                  <TableCell colSpan={7}>
                    <Typography variant="body2" color="text.secondary">
                      {askableSchedulesPage.emptyState}
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                schedules.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600}>
                        {row.workflowDefinitionKey}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        v{row.workflowDefinitionVersion}
                      </Typography>
                      {row.taskDescription ? (
                        <Typography variant="caption" display="block" color="text.secondary">
                          {row.taskDescription}
                        </Typography>
                      ) : null}
                    </TableCell>
                    <TableCell>{row.scheduleKind}</TableCell>
                    <TableCell>
                      <Chip label={row.status} size="small" />
                    </TableCell>
                    <TableCell>{formatWhen(row.nextRunAt)}</TableCell>
                    <TableCell>
                      {formatWhen(row.lastRunAt)}
                      {row.dashboardUrl ? (
                        <Link
                          href={row.dashboardUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          sx={{ display: 'inline-flex', alignItems: 'center', ml: 0.5 }}
                        >
                          WM <OpenInNewIcon sx={{ fontSize: 14 }} />
                        </Link>
                      ) : null}
                    </TableCell>
                    <TableCell>{row.agentId || '—'}</TableCell>
                    <TableCell align="right">
                      <Stack direction="row" spacing={1} justifyContent="flex-end">
                        {row.status === 'ACTIVE' ? (
                          <>
                            <Button
                              size="small"
                              startIcon={<PlayArrowIcon />}
                              disabled={busyId === row.id}
                              onClick={() => runNow(row.id)}
                            >
                              Run now
                            </Button>
                            <Button
                              size="small"
                              color="warning"
                              startIcon={<CancelIcon />}
                              disabled={busyId === row.id}
                              onClick={() => cancelSchedule(row.id)}
                            >
                              Cancel
                            </Button>
                          </>
                        ) : null}
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </Paper>
      </Stack>
    </Box>
  );
}
