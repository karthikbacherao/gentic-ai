'use client';

import { useMemo, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { DASHBOARD_SESSION_KEYS, readDashboardSession, writeDashboardSession } from '@/lib/dashboard-storage';

type OperatorOverview = {
  tenantId: string;
  scope: {
    userId: string;
    spaceName: string;
    scannedNodes: number;
    scanLimit: number;
    filters: {
      nodeType: string | null;
      tag: string | null;
      fromIso: string | null;
      toIso: string | null;
    };
  };
  queue: {
    backlogActive: boolean;
    lagMs: number | null;
    estimatedRemainingNodes: number | null;
    progress: unknown;
    lastCompleted: unknown;
  };
  suppressionAudit: {
    suppressedCount: number;
    rows: Array<{
      nodeId: string;
      nodeType: string;
      updatedAt: string;
      suppressionScore: number;
      suppressUntil?: string;
      preview: string;
      tags: string[];
    }>;
  };
  events: {
    nodeTypeCounts: Record<string, number>;
    topTags: Array<{ tag: string; count: number }>;
    sampledMutations: Array<{
      nodeId: string;
      nodeType: string;
      updatedAt: string;
      suppressionScore: number;
      reinforcement: number;
    }>;
  };
  workflow: {
    workflowWebhookConfigured: boolean;
    workflowRuntimeConfigured: boolean;
    workflowManager: {
      wmConfigured: boolean;
      definitionKey: string;
      definitionVersion: string;
      registrationCached: boolean;
    };
  };
};

export default function OperationsPageClient() {
  const [token, setToken] = useState(() => readDashboardSession(DASHBOARD_SESSION_KEYS.token));
  const [tenantId, setTenantId] = useState(() => readDashboardSession(DASHBOARD_SESSION_KEYS.tenantId));
  const [userId, setUserId] = useState(() => readDashboardSession(DASHBOARD_SESSION_KEYS.userId));
  const [spaceName, setSpaceName] = useState(() => readDashboardSession(DASHBOARD_SESSION_KEYS.spaceName) || 'session:short-term');
  const [scanLimit, setScanLimit] = useState('250');
  const [nodeTypeFilter, setNodeTypeFilter] = useState('');
  const [tagFilter, setTagFilter] = useState('');
  const [fromIso, setFromIso] = useState('');
  const [toIso, setToIso] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [overview, setOverview] = useState<OperatorOverview | null>(null);

  const canRun = useMemo(
    () => Boolean(token.trim() && tenantId.trim() && userId.trim() && spaceName.trim()),
    [spaceName, tenantId, token, userId],
  );

  const buildQs = (): URLSearchParams => {
    const limit = Math.min(1000, Math.max(10, Number.parseInt(scanLimit, 10) || 250));
    const qs = new URLSearchParams({
      userId: userId.trim(),
      spaceName: spaceName.trim(),
      limit: String(limit),
    });
    if (nodeTypeFilter.trim()) qs.set('nodeType', nodeTypeFilter.trim());
    if (tagFilter.trim()) qs.set('tag', tagFilter.trim());
    if (fromIso.trim()) qs.set('fromIso', new Date(fromIso).toISOString());
    if (toIso.trim()) qs.set('toIso', new Date(toIso).toISOString());
    return qs;
  };

  const fetchOverview = async () => {
    setError(null);
    setLoading(true);
    writeDashboardSession(DASHBOARD_SESSION_KEYS.token, token.trim());
    writeDashboardSession(DASHBOARD_SESSION_KEYS.tenantId, tenantId.trim());
    writeDashboardSession(DASHBOARD_SESSION_KEYS.userId, userId.trim());
    writeDashboardSession(DASHBOARD_SESSION_KEYS.spaceName, spaceName.trim());
    const qs = buildQs();
    try {
      const res = await fetch(`/api/mem/operator/overview?${qs.toString()}`, {
        headers: {
          Authorization: `Bearer ${token.trim()}`,
          'X-Tenant-Id': tenantId.trim(),
        },
      });
      const body: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        setError(body ? JSON.stringify(body) : `Request failed (${res.status})`);
        return;
      }
      setOverview(body as OperatorOverview);
    } catch {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  };

  const exportCsv = async () => {
    const qs = buildQs();
    qs.set('format', 'csv');
    const res = await fetch(`/api/mem/operator/overview?${qs.toString()}`, {
      headers: {
        Authorization: `Bearer ${token.trim()}`,
        'X-Tenant-Id': tenantId.trim(),
      },
    });
    if (!res.ok) {
      const body = await res.text();
      setError(body || `Export failed (${res.status})`);
      return;
    }
    const csv = await res.text();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'suppression-audit.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <Box sx={{ py: 3, px: 2, maxWidth: 1200, mx: 'auto' }}>
      <Typography variant="h5" gutterBottom>
        Operations overview
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Queue/backlog posture, suppression audit trails, and event/operator metrics for one tenant/user scope.
      </Typography>
      <Paper sx={{ p: 2, mb: 2 }}>
        <Stack spacing={2}>
          <TextField label="Bearer token" type="password" value={token} onChange={(e) => setToken(e.target.value)} />
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField label="X-Tenant-Id" fullWidth value={tenantId} onChange={(e) => setTenantId(e.target.value)} />
            <TextField label="userId" fullWidth value={userId} onChange={(e) => setUserId(e.target.value)} />
          </Stack>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField label="spaceName" fullWidth value={spaceName} onChange={(e) => setSpaceName(e.target.value)} />
            <TextField
              label="scan limit"
              type="number"
              inputProps={{ min: 10, max: 1000 }}
              value={scanLimit}
              onChange={(e) => setScanLimit(e.target.value)}
            />
          </Stack>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField
              label="nodeType filter"
              fullWidth
              value={nodeTypeFilter}
              onChange={(e) => setNodeTypeFilter(e.target.value)}
            />
            <TextField label="tag filter" fullWidth value={tagFilter} onChange={(e) => setTagFilter(e.target.value)} />
          </Stack>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField
              label="updated from"
              type="datetime-local"
              fullWidth
              value={fromIso}
              onChange={(e) => setFromIso(e.target.value)}
              InputLabelProps={{ shrink: true }}
            />
            <TextField
              label="updated to"
              type="datetime-local"
              fullWidth
              value={toIso}
              onChange={(e) => setToIso(e.target.value)}
              InputLabelProps={{ shrink: true }}
            />
          </Stack>
          <Button disabled={!canRun || loading} variant="contained" onClick={() => fetchOverview()}>
            {loading ? 'Loading…' : 'Load operator overview'}
          </Button>
          <Button disabled={!canRun || loading} variant="outlined" onClick={() => exportCsv()}>
            Export suppression CSV
          </Button>
          {error ? (
            <Alert severity="error" onClose={() => setError(null)}>
              {error}
            </Alert>
          ) : null}
        </Stack>
      </Paper>

      {overview ? (
        <Stack spacing={2}>
          <Alert severity="info">
            Queue backlog: <strong>{overview.queue.backlogActive ? 'active' : 'idle'}</strong> · lag{' '}
            <code>{overview.queue.lagMs ?? '—'} ms</code> · estimated remaining{' '}
            <code>{overview.queue.estimatedRemainingNodes ?? '—'}</code>
          </Alert>
          <Alert severity="info">
            Filters: nodeType <code>{overview.scope.filters.nodeType ?? 'any'}</code> · tag{' '}
            <code>{overview.scope.filters.tag ?? 'any'}</code> · from <code>{overview.scope.filters.fromIso ?? '—'}</code>{' '}
            · to <code>{overview.scope.filters.toIso ?? '—'}</code>
          </Alert>
          <Alert severity="info">
            Workflow posture: webhook {overview.workflow.workflowWebhookConfigured ? 'configured' : 'off'} · runtime{' '}
            {overview.workflow.workflowRuntimeConfigured ? 'configured' : 'off'} · WM{' '}
            {overview.workflow.workflowManager.wmConfigured ? 'configured' : 'off'} (
            <code>
              {overview.workflow.workflowManager.definitionKey}@{overview.workflow.workflowManager.definitionVersion}
            </code>
            )
          </Alert>

          <Paper sx={{ p: 2 }}>
            <Typography variant="subtitle1" gutterBottom>
              Suppression audit trail ({overview.suppressionAudit.suppressedCount})
            </Typography>
            {overview.suppressionAudit.rows.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                No suppressed nodes detected in scanned scope.
              </Typography>
            ) : (
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>nodeId</TableCell>
                    <TableCell>nodeType</TableCell>
                    <TableCell>suppression</TableCell>
                    <TableCell>updatedAt</TableCell>
                    <TableCell>preview</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {overview.suppressionAudit.rows.map((r) => (
                    <TableRow key={r.nodeId}>
                      <TableCell sx={{ wordBreak: 'break-all' }}>{r.nodeId}</TableCell>
                      <TableCell>{r.nodeType}</TableCell>
                      <TableCell>{r.suppressionScore}</TableCell>
                      <TableCell>{r.updatedAt}</TableCell>
                      <TableCell>{r.preview || '—'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Paper>

          <Paper sx={{ p: 2 }}>
            <Typography variant="subtitle1" gutterBottom>
              Event/operator metrics
            </Typography>
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
              <Box sx={{ flex: 1 }}>
                <Typography variant="caption" color="text.secondary">
                  Node type counts
                </Typography>
                <Box component="pre" sx={{ m: 0, fontSize: 12, whiteSpace: 'pre-wrap' }}>
                  {JSON.stringify(overview.events.nodeTypeCounts, null, 2)}
                </Box>
              </Box>
              <Box sx={{ flex: 1 }}>
                <Typography variant="caption" color="text.secondary">
                  Top tags
                </Typography>
                <Box component="pre" sx={{ m: 0, fontSize: 12, whiteSpace: 'pre-wrap' }}>
                  {JSON.stringify(overview.events.topTags, null, 2)}
                </Box>
              </Box>
            </Stack>
          </Paper>

          <Paper sx={{ p: 2 }}>
            <Typography variant="subtitle1" gutterBottom>
              Detailed sampled mutations
            </Typography>
            <Box component="pre" sx={{ m: 0, fontSize: 12, whiteSpace: 'pre-wrap' }}>
              {JSON.stringify(overview.events.sampledMutations, null, 2)}
            </Box>
          </Paper>
        </Stack>
      ) : null}
    </Box>
  );
}

