"use client";

/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module askable/components/operator/WorkflowsPage
 *
 * Wave 2 (P1X-4): tenant workflow editor with dependency validation feedback,
 * revision history, and Workflow Manager instance deep-link after manual run.
 */

import * as React from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Grid,
  Link,
  List,
  ListItem,
  ListItemText,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import SaveIcon from '@mui/icons-material/Save';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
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
  sourceMarkdown?: string;
  createdAt?: string;
  updatedAt?: string;
};

type DependencyIssue = {
  level: string;
  stepId?: string;
  code: string;
  message: string;
};

type CompileResult = {
  message?: string;
  dependencyIssues?: DependencyIssue[];
  diagnostics?: Array<{ level?: string; message?: string }>;
};

export function WorkflowsPage() {
  const { user, getAuthHeaders } = useAuth();
  const activeTenantId = user?.tenantId ?? '';
  const [definitions, setDefinitions] = React.useState<WorkflowDefinition[]>([]);
  const [definitionKey, setDefinitionKey] = React.useState('tenant.lead-followup');
  const [definitionVersion, setDefinitionVersion] = React.useState('1.0.0');
  const [workflowSource, setWorkflowSource] = React.useState<string>(askableWorkflowsPage.defaultSource);
  const [selectedKey, setSelectedKey] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [busy, setBusy] = React.useState(false);
  const [message, setMessage] = React.useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [validationIssues, setValidationIssues] = React.useState<DependencyIssue[]>([]);
  const [lastInstanceUrl, setLastInstanceUrl] = React.useState<string | null>(null);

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
    () =>
      definitions
        .filter((d) => d.definitionKey === selectedKey)
        .sort((a, b) => b.definitionVersion.localeCompare(a.definitionVersion, undefined, { numeric: true })),
    [definitions, selectedKey],
  );

  const compile = async () => {
    setBusy(true);
    setMessage(null);
    setValidationIssues([]);
    setLastInstanceUrl(null);
    try {
      const result = await adminFetch<CompileResult>('/api/askable/admin/workflows', getAuthHeaders(), {
        method: 'POST',
        body: JSON.stringify({
          action: 'compile',
          workflowSource,
          inputFormat: 'markdown',
        }),
      });
      setValidationIssues(result.dependencyIssues ?? []);
      setMessage({
        type: 'success',
        text: result.message ?? askableWorkflowsPage.compileSuccessMessage,
      });
    } catch (e) {
      const err = e as Error & { dependencyIssues?: DependencyIssue[] };
      setValidationIssues(err.dependencyIssues ?? []);
      setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Compile failed' });
    } finally {
      setBusy(false);
    }
  };

  const register = async () => {
    setBusy(true);
    setMessage(null);
    setValidationIssues([]);
    setLastInstanceUrl(null);
    try {
      await adminFetch('/api/askable/admin/workflows', getAuthHeaders(), {
        method: 'POST',
        body: JSON.stringify({
          action: 'register',
          definitionKey,
          definitionVersion,
          workflowSource,
          status: 'PUBLISHED',
          compile: true,
        }),
      });
      setMessage({ type: 'success', text: 'Workflow registered' });
      await refresh();
    } catch (e) {
      const err = e as Error & { dependencyIssues?: DependencyIssue[] };
      setValidationIssues(err.dependencyIssues ?? []);
      setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Register failed' });
    } finally {
      setBusy(false);
    }
  };

  const runWorkflow = async () => {
    setBusy(true);
    setMessage(null);
    setLastInstanceUrl(null);
    try {
      const result = await adminFetch<{ instanceId?: string; dashboardUrl?: string | null }>(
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
      const instanceId = result.instanceId;
      const dashboardUrl = result.dashboardUrl ?? null;
      setLastInstanceUrl(dashboardUrl);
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
    setValidationIssues([]);
    setMessage(null);
  };

  const formatRevisionDate = (value?: string) => {
    if (!value) return '—';
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? value : d.toLocaleString();
  };

  return (
    <>
      <PageHeader title={askableWorkflowsPage.title} subtitle={askableWorkflowsPage.subtitle} />

      {message && (
        <Alert severity={message.type} sx={{ mb: 2 }}>
          {message.text}
          {message.type === 'success' && lastInstanceUrl && (
            <Box sx={{ mt: 1 }}>
              <Link href={lastInstanceUrl} target="_blank" rel="noopener noreferrer">
                Open run in Workflow Manager <OpenInNewIcon sx={{ fontSize: 14, verticalAlign: 'middle' }} />
              </Link>
            </Box>
          )}
        </Alert>
      )}

      {validationIssues.length > 0 && (
        // P1X-4c–d: blocking dependency errors returned from compile/register API.
        <Alert severity="error" sx={{ mb: 2 }}>
          <Typography variant="subtitle2" sx={{ mb: 0.5 }}>
            Dependency validation
          </Typography>
          <List dense disablePadding>
            {validationIssues.map((issue) => (
              <ListItem key={`${issue.code}-${issue.stepId ?? 'global'}-${issue.message}`} disableGutters>
                <ListItemText
                  primary={issue.message}
                  secondary={issue.stepId ? `Step: ${issue.stepId} · ${issue.code}` : issue.code}
                />
              </ListItem>
            ))}
          </List>
        </Alert>
      )}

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
                  borderColor:
                    selectedKey === d.definitionKey && definitionVersion === d.definitionVersion
                      ? 'primary.main'
                      : 'divider',
                  borderRadius: 1,
                  cursor: 'pointer',
                  '&:hover': { bgcolor: 'action.hover' },
                }}
                onClick={() => loadDefinition(d)}
              >
                <Typography variant="subtitle2">{d.definitionKey}</Typography>
                <Typography variant="caption" color="text.secondary" display="block">
                  v{d.definitionVersion}
                  {d.status ? ` · ${d.status}` : ''}
                </Typography>
              </Box>
            ))}
          </Stack>

          {selectedKey && versionsForKey.length > 0 && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>Revision history</Typography>
              <Stack spacing={0.5}>
                {versionsForKey.map((v) => (
                  <Box
                    key={v.definitionVersion}
                    sx={{
                      p: 1,
                      borderRadius: 1,
                      border: 1,
                      borderColor:
                        definitionVersion === v.definitionVersion ? 'primary.light' : 'divider',
                      cursor: 'pointer',
                      '&:hover': { bgcolor: 'action.hover' },
                    }}
                    onClick={() => loadDefinition(v)}
                  >
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Chip size="small" label={`v${v.definitionVersion}`} />
                      {v.status && <Chip size="small" variant="outlined" label={v.status} />}
                    </Stack>
                    <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
                      Updated {formatRevisionDate(v.updatedAt ?? v.createdAt)}
                      {v.policySnapshotHash ? ` · ${v.policySnapshotHash.slice(0, 8)}…` : ''}
                    </Typography>
                  </Box>
                ))}
              </Stack>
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
          </Stack>
        </Grid>
      </Grid>
    </>
  );
}
