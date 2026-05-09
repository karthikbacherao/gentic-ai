'use client';

import { useCallback, useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Divider from '@mui/material/Divider';
import FormControlLabel from '@mui/material/FormControlLabel';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { DASHBOARD_SESSION_KEYS, readDashboardSession, writeDashboardSession } from '@/lib/dashboard-storage';

type SweepRecord = {
  sweepKey: string;
  tenantId: string;
  userId: string;
  examinedCount: number;
  updatedCount: number;
  asOfMs: number;
  cappedToMaxNodes?: number;
  completedAtIso: string;
};

type SweepProgressRecord = {
  sweepKey: string;
  tenantId: string;
  userId: string;
  offset: number;
  universeSignature: string;
  cappedToMaxNodes?: number;
  cumulativeExamined: number;
  cumulativeUpdated: number;
  startedAtIso: string;
  updatedAtIso: string;
};

type SweepStatusResponse = {
  tenantId: string;
  sweepAuth: { cronConfigured: boolean; cronScope: 'mem:sweep' | 'mem:*' };
  workflowWebhookConfigured: boolean;
  workflowManager: {
    wmConfigured: boolean;
    definitionKey: string;
    definitionVersion: string;
    registrationCached: boolean;
  };
};

type WorkflowInstanceLookupResponse = {
  instanceId: string;
  configured: boolean;
  status: { instanceId: string; status: string } | null;
};

export default function SweepsPageClient() {
  const [token, setToken] = useState('');
  const [tenantId, setTenantId] = useState('');
  const [userId, setUserId] = useState('');

  useEffect(() => {
    setToken(readDashboardSession(DASHBOARD_SESSION_KEYS.token));
    setTenantId(readDashboardSession(DASHBOARD_SESSION_KEYS.tenantId));
    setUserId(readDashboardSession(DASHBOARD_SESSION_KEYS.userId));
  }, []);
  const [maxNodes, setMaxNodes] = useState('');
  const [batchSize, setBatchSize] = useState('');
  const [incremental, setIncremental] = useState(false);
  const [nodesBudget, setNodesBudget] = useState('');
  const [loadingLast, setLoadingLast] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(false);
  const [loadingSweep, setLoadingSweep] = useState(false);
  const [loadingAbandon, setLoadingAbandon] = useState(false);
  const [loadingPrime, setLoadingPrime] = useState(false);
  const [loadingInstance, setLoadingInstance] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [record, setRecord] = useState<SweepRecord | null | undefined>();
  const [progress, setProgress] = useState<SweepProgressRecord | null | undefined>();
  const [sweepStatus, setSweepStatus] = useState<SweepStatusResponse | null>(null);
  const [runSummary, setRunSummary] = useState<string | null>(null);
  const [workflowInstanceId, setWorkflowInstanceId] = useState('');
  const [workflowInstanceStatusText, setWorkflowInstanceStatusText] = useState('');

  const persistSettings = () => {
    writeDashboardSession(DASHBOARD_SESSION_KEYS.token, token.trim());
    writeDashboardSession(DASHBOARD_SESSION_KEYS.tenantId, tenantId.trim());
    writeDashboardSession(DASHBOARD_SESSION_KEYS.userId, userId.trim());
  };

  const fetchLast = useCallback(async (options?: { preserveTable?: boolean }) => {
    setError(null);
    setLoadingLast(true);
    if (!options?.preserveTable) {
      setRecord(undefined);
    }
    persistSettings();
    const qs = `userId=${encodeURIComponent(userId.trim())}`;
    try {
      const res = await fetch(`/api/mem/sweep/last?${qs}`, {
        headers: {
          Authorization: `Bearer ${token.trim()}`,
          'X-Tenant-Id': tenantId.trim(),
        },
      });
      const body: unknown = await res.json().catch(() => null);
      if (res.status === 404 && body && typeof body === 'object' && body !== null && 'record' in body) {
        setRecord(null);
        return;
      }
      if (!res.ok) {
        const msg =
          body &&
          typeof body === 'object' &&
          body !== null &&
          'error' in body &&
          typeof (body as { error: unknown }).error === 'string'
            ? (body as { error: string }).error
            : `Request failed (${res.status})`;
        setError(msg);
        setRecord(undefined);
        return;
      }
      if (
        body &&
        typeof body === 'object' &&
        body !== null &&
        'record' in body &&
        typeof (body as { record: unknown }).record === 'object' &&
        (body as { record: SweepRecord }).record !== null
      ) {
        setRecord((body as { record: SweepRecord }).record);
      } else {
        setRecord(null);
      }
    } catch {
      setError('Network error');
      setRecord(undefined);
    } finally {
      setLoadingLast(false);
    }
  }, [tenantId, token, userId]);

  const fetchProgress = useCallback(
    async (options?: { preserveTable?: boolean }) => {
      setError(null);
      setLoadingProgress(true);
      if (!options?.preserveTable) {
        setProgress(undefined);
      }
      persistSettings();
      const qs = `userId=${encodeURIComponent(userId.trim())}`;
      try {
        const res = await fetch(`/api/mem/sweep/progress?${qs}`, {
          headers: {
            Authorization: `Bearer ${token.trim()}`,
            'X-Tenant-Id': tenantId.trim(),
          },
        });
        const body: unknown = await res.json().catch(() => null);
        if (res.status === 404 && body && typeof body === 'object' && body !== null && 'progress' in body) {
          setProgress(null);
          return;
        }
        if (!res.ok) {
          const msg =
            body &&
            typeof body === 'object' &&
            body !== null &&
            'error' in body &&
            typeof (body as { error: unknown }).error === 'string'
              ? (body as { error: string }).error
              : `Request failed (${res.status})`;
          setError(msg);
          setProgress(undefined);
          return;
        }
        if (
          body &&
          typeof body === 'object' &&
          body !== null &&
          'progress' in body &&
          typeof (body as { progress: unknown }).progress === 'object' &&
          (body as { progress: SweepProgressRecord }).progress !== null
        ) {
          setProgress((body as { progress: SweepProgressRecord }).progress);
        } else {
          setProgress(null);
        }
      } catch {
        setError('Network error');
        setProgress(undefined);
      } finally {
        setLoadingProgress(false);
      }
    },
    [tenantId, token, userId]
  );

  const fetchSweepStatus = useCallback(async () => {
    if (!token.trim() || !tenantId.trim()) return;
    try {
      const res = await fetch('/api/mem/sweep/status', {
        headers: {
          Authorization: `Bearer ${token.trim()}`,
          'X-Tenant-Id': tenantId.trim(),
        },
      });
      const body: unknown = await res.json().catch(() => null);
      if (!res.ok || !body || typeof body !== 'object') {
        setSweepStatus(null);
        return;
      }
      const b = body as Partial<SweepStatusResponse>;
      if (
        b.sweepAuth &&
        typeof b.sweepAuth === 'object' &&
        typeof (b.sweepAuth as { cronConfigured?: unknown }).cronConfigured === 'boolean' &&
        ((b.sweepAuth as { cronScope?: unknown }).cronScope === 'mem:sweep' ||
          (b.sweepAuth as { cronScope?: unknown }).cronScope === 'mem:*') &&
        typeof b.workflowWebhookConfigured === 'boolean' &&
        b.workflowManager &&
        typeof b.workflowManager === 'object' &&
        typeof (b.workflowManager as { wmConfigured?: unknown }).wmConfigured === 'boolean' &&
        typeof (b.workflowManager as { definitionKey?: unknown }).definitionKey === 'string' &&
        typeof (b.workflowManager as { definitionVersion?: unknown }).definitionVersion === 'string' &&
        typeof (b.workflowManager as { registrationCached?: unknown }).registrationCached === 'boolean'
      ) {
        setSweepStatus(b as SweepStatusResponse);
      } else {
        setSweepStatus(null);
      }
    } catch {
      setSweepStatus(null);
    }
  }, [tenantId, token]);

  useEffect(() => {
    if (token.trim() && tenantId.trim()) {
      void fetchSweepStatus();
    }
  }, [fetchSweepStatus, tenantId, token]);

  const runSweep = useCallback(async () => {
    setError(null);
    setRunSummary(null);
    setLoadingSweep(true);
    persistSettings();

    const payload: Record<string, unknown> = { userId: userId.trim() };
    const mn = maxNodes.trim();
    if (mn) {
      const n = Number.parseInt(mn, 10);
      if (Number.isFinite(n) && n >= 1) payload.maxNodes = Math.min(50_000, n);
    }
    const bs = batchSize.trim();
    if (bs) {
      const n = Number.parseInt(bs, 10);
      if (Number.isFinite(n) && n >= 1) payload.batchSize = Math.min(500, n);
    }
    if (incremental) {
      payload.incremental = true;
      const nb = nodesBudget.trim();
      if (nb) {
        const n = Number.parseInt(nb, 10);
        if (Number.isFinite(n) && n >= 1) payload.nodesBudget = Math.min(5000, n);
      }
    }

    try {
      const res = await fetch('/api/mem/sweep/recency-decay', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token.trim()}`,
          'X-Tenant-Id': tenantId.trim(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });
      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        const msg =
          data && typeof data === 'object' && data !== null && 'error' in data
            ? JSON.stringify(data)
            : `Request failed (${res.status})`;
        setError(msg);
        return;
      }
      setRunSummary(JSON.stringify(data, null, 2));
      const partial =
        data &&
        typeof data === 'object' &&
        data !== null &&
        'incrementalFinished' in data &&
        (data as { incrementalFinished?: boolean }).incrementalFinished === false;
      await Promise.all([
        partial ? Promise.resolve() : fetchLast({ preserveTable: true }),
        fetchProgress({ preserveTable: true }),
      ]);
    } catch {
      setError('Network error');
    } finally {
      setLoadingSweep(false);
    }
  }, [
    batchSize,
    fetchLast,
    fetchProgress,
    incremental,
    maxNodes,
    nodesBudget,
    persistSettings,
    tenantId,
    token,
    userId,
  ]);

  const abandonIncrementalRun = useCallback(async () => {
    setError(null);
    setRunSummary(null);
    setLoadingAbandon(true);
    persistSettings();
    try {
      const res = await fetch('/api/mem/sweep/recency-decay', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token.trim()}`,
          'X-Tenant-Id': tenantId.trim(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userId: userId.trim(), abandonIncremental: true }),
      });
      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        setError(JSON.stringify(data));
        return;
      }
      setRunSummary(JSON.stringify(data, null, 2));
      await fetchProgress({ preserveTable: true });
    } catch {
      setError('Network error');
    } finally {
      setLoadingAbandon(false);
    }
  }, [fetchProgress, persistSettings, tenantId, token, userId]);

  const primeWorkflowDefinition = useCallback(async () => {
    setError(null);
    setLoadingPrime(true);
    persistSettings();
    try {
      const res = await fetch('/api/mem/sweep/status', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token.trim()}`,
          'X-Tenant-Id': tenantId.trim(),
        },
      });
      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data ? JSON.stringify(data) : `Request failed (${res.status})`);
        return;
      }
      await fetchSweepStatus();
      setRunSummary(JSON.stringify(data, null, 2));
    } catch {
      setError('Network error');
    } finally {
      setLoadingPrime(false);
    }
  }, [fetchSweepStatus, persistSettings, tenantId, token]);

  const fetchWorkflowInstanceStatus = useCallback(async () => {
    setError(null);
    setLoadingInstance(true);
    setWorkflowInstanceStatusText('');
    persistSettings();
    const id = workflowInstanceId.trim();
    if (!id) {
      setLoadingInstance(false);
      setError('Workflow instance id is required');
      return;
    }
    try {
      const res = await fetch(`/api/mem/workflow/instance/${encodeURIComponent(id)}`, {
        headers: {
          Authorization: `Bearer ${token.trim()}`,
          'X-Tenant-Id': tenantId.trim(),
        },
      });
      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        setWorkflowInstanceStatusText(JSON.stringify(data, null, 2));
        return;
      }
      const parsed = data as WorkflowInstanceLookupResponse;
      setWorkflowInstanceStatusText(JSON.stringify(parsed, null, 2));
    } catch {
      setError('Network error');
    } finally {
      setLoadingInstance(false);
    }
  }, [persistSettings, tenantId, token, workflowInstanceId]);

  const canAuth = Boolean(token.trim() && tenantId.trim() && userId.trim());
  const busy =
    loadingLast || loadingProgress || loadingSweep || loadingAbandon || loadingPrime || loadingInstance;

  return (
    <Box sx={{ py: 3, px: 2, maxWidth: 960, mx: 'auto' }}>
      <Typography variant="h5" gutterBottom>
        Memory sweeps · recency decay
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Phase 1 operator view. Credential values stay in{' '}
        <code>sessionStorage</code> only in this browser. Use the same Bearer token as API debug calls.
      </Typography>

      <Paper sx={{ p: 2 }}>
        <Stack spacing={2}>
          <TextField
            label="Bearer token"
            type="password"
            fullWidth
            autoComplete="off"
            value={token}
            onChange={(e) => setToken(e.target.value)}
          />
          <TextField label="X-Tenant-Id" fullWidth value={tenantId} onChange={(e) => setTenantId(e.target.value)} />
          <TextField label="Target userId" fullWidth required value={userId} onChange={(e) => setUserId(e.target.value)} />
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField
              label="maxNodes (optional)"
              fullWidth
              type="number"
              helperText="Default 5000 if empty"
              value={maxNodes}
              onChange={(e) => setMaxNodes(e.target.value)}
              inputProps={{ min: 1, max: 50000 }}
            />
            <TextField
              label="batchSize (optional)"
              fullWidth
              type="number"
              helperText="Default 100 if empty"
              value={batchSize}
              onChange={(e) => setBatchSize(e.target.value)}
              inputProps={{ min: 1, max: 500 }}
            />
          </Stack>
          <FormControlLabel
            control={<Checkbox checked={incremental} onChange={(e) => setIncremental(e.target.checked)} />}
            label="Incremental sweep (Redis cursor; nodesBudget per request; webhook only when finished)"
          />
          {incremental ? (
            <TextField
              label="nodesBudget (optional)"
              fullWidth
              type="number"
              helperText="Default 500 node ids per POST if empty"
              value={nodesBudget}
              onChange={(e) => setNodesBudget(e.target.value)}
              inputProps={{ min: 1, max: 5000 }}
            />
          ) : null}
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} flexWrap="wrap">
            <Button variant="contained" disabled={busy || !canAuth} onClick={() => fetchLast()}>
              {loadingLast ? 'Loading…' : 'Load last sweep'}
            </Button>
            <Button variant="outlined" disabled={busy || !canAuth} onClick={() => fetchProgress()}>
              {loadingProgress ? 'Loading…' : 'Load incremental cursor'}
            </Button>
            <Button variant="outlined" disabled={busy || !canAuth} color="warning" onClick={() => runSweep()}>
              {loadingSweep ? 'Running sweep…' : 'Run recency decay now'}
            </Button>
            <Button variant="text" disabled={busy || !canAuth} color="secondary" onClick={() => abandonIncrementalRun()}>
              {loadingAbandon ? '…' : 'Clear incremental cursor'}
            </Button>
            <Button variant="text" disabled={busy || !token.trim() || !tenantId.trim()} onClick={() => primeWorkflowDefinition()}>
              {loadingPrime ? 'Priming…' : 'Prime WM definition now'}
            </Button>
            <Typography variant="caption" sx={{ alignSelf: 'center' }}>
              Completed runs: <code>GET /api/mem/sweep/last</code>. In-flight incremental cursor:{' '}
              <code>GET /api/mem/sweep/progress</code>.
            </Typography>
          </Stack>
          {sweepStatus ? (
            <Alert severity="info">
              Sweep auth posture: cron bearer {sweepStatus.sweepAuth.cronConfigured ? 'configured' : 'not configured'} (
              scope <code>{sweepStatus.sweepAuth.cronScope}</code>). Workflow webhook{' '}
              {sweepStatus.workflowWebhookConfigured ? 'configured' : 'not configured'}. WM{' '}
              {sweepStatus.workflowManager.wmConfigured ? 'configured' : 'not configured'} (definition{' '}
              <code>
                {sweepStatus.workflowManager.definitionKey}@{sweepStatus.workflowManager.definitionVersion}
              </code>
              , preflight cache {sweepStatus.workflowManager.registrationCached ? 'primed' : 'not primed'}; manual prime
              requires <code>mem:write</code>).
            </Alert>
          ) : null}
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField
              label="Workflow instance id (optional inspector)"
              fullWidth
              value={workflowInstanceId}
              onChange={(e) => setWorkflowInstanceId(e.target.value)}
              placeholder="inst_..."
            />
            <Button
              variant="outlined"
              disabled={busy || !token.trim() || !tenantId.trim()}
              onClick={() => fetchWorkflowInstanceStatus()}
            >
              {loadingInstance ? 'Loading…' : 'Check WM instance'}
            </Button>
          </Stack>
          {workflowInstanceStatusText ? (
            <Alert severity="info" onClose={() => setWorkflowInstanceStatusText('')}>
              <Typography variant="caption" component="pre" sx={{ m: 0, whiteSpace: 'pre-wrap' }}>
                {workflowInstanceStatusText}
              </Typography>
            </Alert>
          ) : null}
          {runSummary ? (
            <Alert severity="success" onClose={() => setRunSummary(null)}>
              <Typography variant="caption" component="pre" sx={{ m: 0, whiteSpace: 'pre-wrap' }}>
                {runSummary}
              </Typography>
            </Alert>
          ) : null}
          {error ? (
            <Alert severity="error" onClose={() => setError(null)}>
              {error}
            </Alert>
          ) : null}
          <Divider />
          <Typography variant="subtitle2" gutterBottom sx={{ mt: 1 }}>
            Last completed sweep
          </Typography>
          {record === undefined ? (
            <Typography variant="body2" color="text.secondary">
              Use “Load last sweep”.
            </Typography>
          ) : record === null ? (
            <Alert severity="info">No persisted sweep checkpoint for this tenant + user.</Alert>
          ) : (
            <Table size="small">
              <TableBody>
                <TableRow>
                  <TableCell component="th" scope="row">
                    Completed
                  </TableCell>
                  <TableCell>{record.completedAtIso}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell component="th" scope="row">
                    examinedCount
                  </TableCell>
                  <TableCell>{record.examinedCount}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell component="th" scope="row">
                    updatedCount
                  </TableCell>
                  <TableCell>{record.updatedCount}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell component="th" scope="row">
                    cappedToMaxNodes
                  </TableCell>
                  <TableCell>{record.cappedToMaxNodes ?? '—'}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell component="th" scope="row">
                    asOfMs
                  </TableCell>
                  <TableCell>{record.asOfMs}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          )}

          <Divider sx={{ my: 2 }} />
          <Typography variant="subtitle2" gutterBottom>
            Incremental cursor (in-flight)
          </Typography>
          {progress === undefined ? (
            <Typography variant="body2" color="text.secondary">
              Use “Load incremental cursor”.
            </Typography>
          ) : progress === null ? (
            <Alert severity="info">No saved incremental sweep cursor for this tenant + user.</Alert>
          ) : (
            <Table size="small">
              <TableBody>
                <TableRow>
                  <TableCell component="th" scope="row">
                    offset
                  </TableCell>
                  <TableCell>{progress.offset}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell component="th" scope="row">
                    cumulativeExamined
                  </TableCell>
                  <TableCell>{progress.cumulativeExamined}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell component="th" scope="row">
                    cumulativeUpdated
                  </TableCell>
                  <TableCell>{progress.cumulativeUpdated}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell component="th" scope="row">
                    universeSignature
                  </TableCell>
                  <TableCell sx={{ wordBreak: 'break-all' }}>{progress.universeSignature}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell component="th" scope="row">
                    cappedToMaxNodes
                  </TableCell>
                  <TableCell>{progress.cappedToMaxNodes ?? '—'}</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell component="th" scope="row">
                    updatedAtIso
                  </TableCell>
                  <TableCell>{progress.updatedAtIso}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          )}
        </Stack>
      </Paper>

    </Box>
  );
}
