"use client";

import * as React from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Divider,
  Grid,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import SaveIcon from '@mui/icons-material/Save';
import { PageHeader } from '@repo/ui/dashboard';
import { useAuth } from '@/contexts/AuthContext';
import { askableWorkflowsPage } from '@/cms/askable-dashboard';
import { adminFetch } from '@/lib/admin/admin-fetch';

type WorkflowDefinition = {
  id?: string;
  definitionKey: string;
  definitionVersion: string;
  status?: string;
  policySnapshotHash?: string;
  compiledGraphJson?: {
    triggers?: Array<{ eventId?: string; sourceText?: string; type?: string }>;
    steps?: unknown[];
  };
  sourceMarkdown?: string;
};

export function WorkflowsPage() {
  const { user, getAuthHeaders } = useAuth();
  const activeTenantId = user?.tenantId ?? '';
  const [definitions, setDefinitions] = React.useState<WorkflowDefinition[]>([]);
  const [definitionKey, setDefinitionKey] = React.useState('tenant.lead-followup');
  const [definitionVersion, setDefinitionVersion] = React.useState('1.0.0');
  const [workflowSource, setWorkflowSource] = React.useState<string>(askableWorkflowsPage.defaultSource);
  const [compileResult, setCompileResult] = React.useState<Record<string, unknown> | null>(null);
  const [selectedKey, setSelectedKey] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [busy, setBusy] = React.useState(false);
  const [message, setMessage] = React.useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const refresh = React.useCallback(async () => {
    const headers = getAuthHeaders();
    if (!headers.Authorization) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await adminFetch<{ definitions: WorkflowDefinition[] }>(
        '/api/askable/admin/workflows',
        headers,
      );
      setDefinitions(data.definitions ?? []);
    } catch (e) {
      setMessage({ type: 'error', text: e instanceof Error ? e.message : 'Failed to load workflows' });
    } finally {
      setLoading(false);
    }
  }, [getAuthHeaders, activeTenantId]);

  React.useEffect(() => {
    refresh();
  }, [refresh]);

  const versionsForKey = React.useMemo(
    () => definitions.filter((d) => d.definitionKey === selectedKey),
    [definitions, selectedKey],
  );

  const compile = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const result = await adminFetch<Record<string, unknown>>('/api/askable/admin/workflows', getAuthHeaders(), {
        method: 'POST',
        body: JSON.stringify({
          action: 'compile',
          workflowSource,
          inputFormat: 'markdown',
        }),
      });
      setCompileResult(result);
      setMessage({ type: 'success', text: 'Compiled successfully' });
    } catch (e) {
      setMessage({ type: 'error', text: e instanceof Error ? e.message : 'Compile failed' });
    } finally {
      setBusy(false);
    }
  };

  const register = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const compiledGraphJson =
        compileResult?.compiledGraphJson ?? compileResult?.graph ?? undefined;
      await adminFetch('/api/askable/admin/workflows', getAuthHeaders(), {
        method: 'POST',
        body: JSON.stringify({
          action: 'register',
          definitionKey,
          definitionVersion,
          workflowSource,
          status: 'PUBLISHED',
          compiledGraphJson,
          compile: !compiledGraphJson,
        }),
      });
      setMessage({ type: 'success', text: 'Workflow registered' });
      await refresh();
    } catch (e) {
      setMessage({ type: 'error', text: e instanceof Error ? e.message : 'Register failed' });
    } finally {
      setBusy(false);
    }
  };

  const runWorkflow = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const result = await adminFetch<{ instance?: { id?: string } }>(
        '/api/askable/admin/workflows/instances',
        getAuthHeaders(),
        {
          method: 'POST',
          body: JSON.stringify({
            definitionKey,
            definitionVersion,
            task: 'Manual run from Askable dashboard',
          }),
        },
      );
      const instanceId = result.instance?.id;
      setMessage({
        type: 'success',
        text: instanceId ? `Started instance ${instanceId}` : 'Workflow instance started',
      });
    } catch (e) {
      setMessage({ type: 'error', text: e instanceof Error ? e.message : 'Run failed' });
    } finally {
      setBusy(false);
    }
  };

  const loadDefinition = (def: WorkflowDefinition) => {
    setSelectedKey(def.definitionKey);
    setDefinitionKey(def.definitionKey);
    setDefinitionVersion(def.definitionVersion);
    if (def.sourceMarkdown) setWorkflowSource(def.sourceMarkdown);
    setCompileResult(def.compiledGraphJson ? { compiledGraphJson: def.compiledGraphJson } : null);
  };

  const triggers =
    (compileResult?.compiledGraphJson as WorkflowDefinition['compiledGraphJson'])?.triggers ??
    (compileResult?.triggers as WorkflowDefinition['compiledGraphJson'])?.triggers;

  return (
    <>
      <PageHeader title={askableWorkflowsPage.title} subtitle={askableWorkflowsPage.subtitle} />

      {message && <Alert severity={message.type} sx={{ mb: 2 }}>{message.text}</Alert>}

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 4 }}>
          <Typography variant="subtitle1" sx={{ mb: 1 }}>Registered workflows</Typography>
          <Stack spacing={1}>
            {loading && <Typography variant="body2" color="text.secondary">Loading…</Typography>}
            {!loading && definitions.length === 0 && (
              <Typography variant="body2" color="text.secondary">No workflows yet</Typography>
            )}
            {definitions.map((d) => (
              <Box
                key={`${d.definitionKey}-${d.definitionVersion}`}
                sx={{
                  p: 1.5,
                  border: 1,
                  borderColor: 'divider',
                  borderRadius: 1,
                  cursor: 'pointer',
                  '&:hover': { bgcolor: 'action.hover' },
                }}
                onClick={() => loadDefinition(d)}
              >
                <Typography variant="subtitle2">{d.definitionKey}</Typography>
                <Typography variant="caption" color="text.secondary">
                  v{d.definitionVersion}
                  {d.status ? ` · ${d.status}` : ''}
                </Typography>
              </Box>
            ))}
          </Stack>

          {selectedKey && versionsForKey.length > 1 && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>Revision history</Typography>
              {versionsForKey.map((v) => (
                <Chip
                  key={v.definitionVersion}
                  label={`v${v.definitionVersion}`}
                  size="small"
                  sx={{ mr: 0.5, mb: 0.5 }}
                  onClick={() => loadDefinition(v)}
                />
              ))}
            </Box>
          )}
        </Grid>

        <Grid size={{ xs: 12, md: 8 }}>
          <Stack spacing={2}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                label="Definition key"
                value={definitionKey}
                onChange={(e) => setDefinitionKey(e.target.value)}
                fullWidth
              />
              <TextField
                label="Version"
                value={definitionVersion}
                onChange={(e) => setDefinitionVersion(e.target.value)}
                sx={{ minWidth: 140 }}
              />
            </Stack>

            <TextField
              label="Workflow source (Markdown)"
              multiline
              minRows={14}
              value={workflowSource}
              onChange={(e) => setWorkflowSource(e.target.value)}
              fullWidth
            />

            <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
              <Button variant="outlined" disabled={busy} onClick={compile}>
                Compile & validate
              </Button>
              <Button variant="contained" startIcon={<SaveIcon />} disabled={busy} onClick={register}>
                Register
              </Button>
              <Button variant="contained" color="secondary" startIcon={<PlayArrowIcon />} disabled={busy} onClick={runWorkflow}>
                Run
              </Button>
            </Stack>

            {compileResult && (
              <>
                <Divider />
                <Typography variant="subtitle1">Compile output</Typography>
                {compileResult.policySnapshotHash && (
                  <Typography variant="body2" color="text.secondary">
                    Policy hash: {String(compileResult.policySnapshotHash)}
                  </Typography>
                )}
                {Array.isArray(triggers) && triggers.length > 0 && (
                  <Box>
                    <Typography variant="subtitle2" sx={{ mb: 1 }}>Compiled triggers (read-only)</Typography>
                    {triggers.map((t, i) => (
                      <Chip
                        key={i}
                        size="small"
                        label={t.sourceText ?? t.eventId ?? t.type ?? 'trigger'}
                        sx={{ mr: 0.5, mb: 0.5 }}
                      />
                    ))}
                  </Box>
                )}
                <Box
                  component="pre"
                  sx={{
                    p: 2,
                    bgcolor: 'action.hover',
                    borderRadius: 1,
                    fontSize: 11,
                    maxHeight: 280,
                    overflow: 'auto',
                  }}
                >
                  {JSON.stringify(compileResult.compiledGraphJson ?? compileResult, null, 2)}
                </Box>
              </>
            )}
          </Stack>
        </Grid>
      </Grid>
    </>
  );
}
