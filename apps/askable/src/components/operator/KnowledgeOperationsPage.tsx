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
 * @module askable/components/operator/KnowledgeOperationsPage
 *
 * Wave 2 (P1X-3c): ingest job grid includes post-ingest processor run summary column.
 */

import * as React from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import { DataGrid, type GridColDef } from '@mui/x-data-grid';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import RefreshIcon from '@mui/icons-material/Refresh';
import { PageHeader } from '@repo/ui/dashboard';
import { useAuth } from '@/contexts/AuthContext';
import { askableKnowledgePage } from '@/cms/askable-dashboard';
import { adminFetch, adminKnowledgeCollectionsPath, adminKnowledgeJobsPath, adminKnowledgeStatusPath } from '@/lib/admin/admin-fetch';
import { effectiveIngestJobStatus, isIngestJobStillRunning } from '@/lib/admin/ingest-job-ui';
import { mergeWebsiteCollection } from '@/lib/admin/onboarding-state';

type Collection = {
  id: string;
  key: string;
  name: string;
  isDefault: boolean;
  publication?: {
    sourceDocumentCount: number;
    sourceChunkCount: number;
    latestProcessedAt: string | null;
    isDegradedRead: boolean;
  } | null;
};

type IngestJob = {
  id: string;
  jobType: string;
  status: string;
  parentJobId: string | null;
  sourceBindingId: string | null;
  errorMessage: string | null;
  createdAt: string;
  completedAt: string | null;
  payload?: unknown;
  crawlCheckpoint?: {
    siteRootUrl: string;
    pagesQueued: number;
    pagesCompleted: number;
  } | null;
  ingestArtifact?: {
    fileName: string;
    contentRef: string;
  } | null;
  _count?: { childJobs: number };
  sourceDocument?: {
    id: string;
    ingestProcessorRuns: Array<{
      processorKey: string;
      status: string;
      completedAt: string | null;
    }>;
  } | null;
};

function ingestJobSourceLabel(row: IngestJob): string {
  if (row.crawlCheckpoint?.siteRootUrl) {
    return row.crawlCheckpoint.siteRootUrl;
  }
  if (row.ingestArtifact?.fileName) {
    return row.ingestArtifact.fileName;
  }
  const payload =
    typeof row.payload === 'object' && row.payload ? (row.payload as Record<string, unknown>) : {};
  if (typeof payload.contentRef === 'string') {
    const parts = payload.contentRef.split('/');
    return parts[parts.length - 1] || payload.contentRef;
  }
  return '—';
}

function statusColor(status: string): 'default' | 'success' | 'warning' | 'error' {
  const s = status.toUpperCase();
  if (s === 'SUCCEEDED' || s === 'COMPLETED') return 'success';
  if (s === 'FAILED') return 'error';
  if (s === 'RUNNING' || s === 'QUEUED' || s === 'PROCESSING') return 'warning';
  return 'default';
}

function ingestJobStatusLabel(row: IngestJob, polled?: { effectiveStatus?: string; progressLabel?: string }): string {
  if (polled?.effectiveStatus) {
    return polled.effectiveStatus;
  }
  const effective = effectiveIngestJobStatus(row);
  const status = String(row.status ?? '');
  if (
    row.jobType === 'INGEST_SITE_CRAWL' &&
    status.toUpperCase() === 'RUNNING' &&
    row.crawlCheckpoint &&
    (row.crawlCheckpoint.pagesQueued ?? 0) > (row.crawlCheckpoint.pagesCompleted ?? 0)
  ) {
    return 'Processing';
  }
  return effective;
}

/** P1X-3c: summarize {@link AskbIngestProcessorRun} rows for the job grid. */
function processorRunsSummary(row: IngestJob): string {
  const runs = row.sourceDocument?.ingestProcessorRuns ?? [];
  if (runs.length === 0) return '—';
  const succeeded = runs.filter((r) => r.status.toUpperCase() === 'SUCCEEDED').length;
  const failed = runs.filter((r) => r.status.toUpperCase() === 'FAILED').length;
  if (failed > 0) {
    return `${succeeded}/${runs.length} ok · ${failed} failed`;
  }
  return `${succeeded}/${runs.length} processors`;
}

function processorRunsDetail(row: IngestJob): string {
  const runs = row.sourceDocument?.ingestProcessorRuns ?? [];
  if (runs.length === 0) return '';
  return runs.map((r) => `${r.processorKey}: ${r.status}`).join(', ');
}

export function KnowledgeOperationsPage() {
  const { user, getAuthHeaders } = useAuth();
  const activeTenantId = user?.tenantId ?? '';
  const [tab, setTab] = React.useState(0);
  const [collections, setCollections] = React.useState<Collection[]>([]);
  const [jobs, setJobs] = React.useState<IngestJob[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [message, setMessage] = React.useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [collectionId, setCollectionId] = React.useState('');
  const [siteUrl, setSiteUrl] = React.useState('');
  const [crawlMode, setCrawlMode] = React.useState<'BASIC' | 'SITEMAP' | 'FULL_SITE'>('BASIC');
  const [pageUrl, setPageUrl] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);
  const [jobProgress, setJobProgress] = React.useState<
    Record<string, { progressPercent: number; progressLabel: string; effectiveStatus?: string }>
  >({});
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const completedPollRef = React.useRef<Set<string>>(new Set());
  const jobProgressRef = React.useRef(jobProgress);
  const pollTimerRef = React.useRef<number | null>(null);

  jobProgressRef.current = jobProgress;

  React.useEffect(() => {
    completedPollRef.current = new Set();
    if (pollTimerRef.current) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, [activeTenantId]);

  React.useEffect(() => {
    setCollectionId('');
    setSiteUrl('');
    setPageUrl('');
  }, [activeTenantId]);

  React.useEffect(() => {
    if (!activeTenantId) return;
    const cached = mergeWebsiteCollection(activeTenantId, []);
    if (cached.length > 0) {
      setCollections(cached);
      setCollectionId((prev) => prev || cached[0]?.id || '');
    }
  }, [activeTenantId]);

  const refresh = React.useCallback(async (options?: { silent?: boolean }) => {
    const headers = getAuthHeaders();
    if (!headers.Authorization) {
      setLoading(false);
      return;
    }
    const silent = options?.silent === true;
    if (!silent) {
      setLoading(true);
    }
    try {
      const [colData, jobData] = await Promise.all([
        adminFetch<{ collections: Collection[] }>(adminKnowledgeCollectionsPath(activeTenantId), headers),
        adminFetch<{ jobs: IngestJob[] }>(
          adminKnowledgeJobsPath(activeTenantId, { parentOnly: true, limit: 50 }),
          headers,
        ),
      ]);
      const mergedCollections = mergeWebsiteCollection(activeTenantId, colData.collections ?? []);
      setCollections(mergedCollections);
      setJobs(jobData.jobs ?? []);
      const defaultCol = mergedCollections.find((c) => c.isDefault) ?? mergedCollections[0];
      setCollectionId((prev) => prev || defaultCol?.id || '');
    } catch (e) {
      setMessage({ type: 'error', text: e instanceof Error ? e.message : 'Failed to load' });
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, [getAuthHeaders, activeTenantId]);

  React.useEffect(() => {
    refresh();
  }, [refresh]);

  React.useEffect(() => {
    const running = jobs.filter((job) =>
      isIngestJobStillRunning(job, jobProgressRef.current[job.id]),
    );
    if (running.length === 0) {
      return;
    }

    const headers = getAuthHeaders();
    if (!headers.Authorization) {
      return;
    }

    const stopPolling = () => {
      if (pollTimerRef.current) {
        window.clearInterval(pollTimerRef.current);
        pollTimerRef.current = null;
      }
    };

    const poll = async () => {
      const active = jobs.filter((job) =>
        isIngestJobStillRunning(job, jobProgressRef.current[job.id]),
      );
      if (active.length === 0) {
        stopPolling();
        return;
      }

      const updates: Record<string, { progressPercent: number; progressLabel: string; effectiveStatus?: string }> = {};
      let shouldRefreshJobs = false;
      await Promise.all(
        active.map(async (job) => {
          try {
            const data = await adminFetch<{
              status?: { progressPercent: number; progressLabel: string; effectiveStatus?: string };
            }>(adminKnowledgeStatusPath(job.id, activeTenantId), headers);
            if (data.status) {
              updates[job.id] = {
                progressPercent: data.status.progressPercent,
                progressLabel: data.status.progressLabel,
                effectiveStatus: data.status.effectiveStatus,
              };
              const materiallyComplete =
                data.status.progressPercent >= 100 ||
                data.status.effectiveStatus === 'COMPLETED';
              if (materiallyComplete && !completedPollRef.current.has(job.id)) {
                completedPollRef.current.add(job.id);
                shouldRefreshJobs = true;
              }
            }
          } catch {
            // ignore per-job poll errors
          }
        }),
      );
      if (Object.keys(updates).length > 0) {
        setJobProgress((prev) => {
          const next = { ...prev, ...updates };
          jobProgressRef.current = next;
          return next;
        });
      }
      if (shouldRefreshJobs) {
        void refresh({ silent: true });
      }

      const stillRunning = jobs.filter((job) =>
        isIngestJobStillRunning(job, jobProgressRef.current[job.id]),
      );
      if (stillRunning.length === 0) {
        stopPolling();
      }
    };

    void poll();
    pollTimerRef.current = window.setInterval(() => void poll(), 5_000);
    return stopPolling;
  }, [jobs, getAuthHeaders, activeTenantId, refresh]);

  const startCrawl = async () => {
    setSubmitting(true);
    setMessage(null);
    try {
      const mode = askableKnowledgePage.crawlModes.find((m) => m.id === crawlMode);
      await adminFetch('/api/askable/admin/knowledge/crawl', getAuthHeaders(), {
        method: 'POST',
        body: JSON.stringify({
          siteRootUrl: siteUrl.trim(),
          knowledgeCollectionId: collectionId || undefined,
          crawlMode,
          maxPages: mode?.maxPages ?? undefined,
        }),
      });
      setMessage({ type: 'success', text: 'Crawl started' });
      setSiteUrl('');
      await refresh();
    } catch (e) {
      setMessage({ type: 'error', text: e instanceof Error ? e.message : 'Crawl failed' });
    } finally {
      setSubmitting(false);
    }
  };

  const ingestSinglePage = async () => {
    setSubmitting(true);
    setMessage(null);
    try {
      await adminFetch('/api/askable/admin/knowledge/crawl', getAuthHeaders(), {
        method: 'POST',
        body: JSON.stringify({
          siteRootUrl: pageUrl.trim(),
          knowledgeCollectionId: collectionId || undefined,
          crawlMode: 'BASIC',
          maxPages: 1,
        }),
      });
      setMessage({ type: 'success', text: 'Page ingest queued' });
      setPageUrl('');
      await refresh();
    } catch (e) {
      setMessage({ type: 'error', text: e instanceof Error ? e.message : 'Page ingest failed' });
    } finally {
      setSubmitting(false);
    }
  };

  const uploadFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setSubmitting(true);
    setMessage(null);
    try {
      let started = 0;
      const warnings: string[] = [];
      for (const file of Array.from(files)) {
        const form = new FormData();
        form.append('file', file);
        form.append('tenantId', activeTenantId);
        if (collectionId) form.append('knowledgeCollectionId', collectionId);
        const result = await adminFetch<{
          warning?: string;
          workflow?: { started?: boolean };
          ingestJob?: { id: string };
        }>('/api/askable/admin/knowledge/uploads', getAuthHeaders(), {
          method: 'POST',
          body: form,
        });
        if (result.workflow?.started !== false && !result.warning) {
          started += 1;
        } else if (result.warning) {
          warnings.push(`${file.name}: ${result.warning}`);
        } else {
          started += 1;
        }
      }
      if (warnings.length > 0) {
        setMessage({ type: 'error', text: warnings.join(' ') });
      } else {
        setMessage({
          type: 'success',
          text: `Uploaded ${files.length} file(s). Ingest started for ${started}.`,
        });
      }
      await refresh();
    } catch (e) {
      setMessage({ type: 'error', text: e instanceof Error ? e.message : 'Upload failed' });
    } finally {
      setSubmitting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const reingest = async (jobId: string) => {
    try {
      await adminFetch('/api/askable/admin/knowledge/reingest', getAuthHeaders(), {
        method: 'POST',
        body: JSON.stringify({ jobId, tenantId: activeTenantId }),
      });
      setMessage({ type: 'success', text: 'Re-ingest started (force)' });
      await refresh();
    } catch (e) {
      setMessage({ type: 'error', text: e instanceof Error ? e.message : 'Re-ingest failed' });
    }
  };

  const jobColumns: GridColDef[] = [
    { field: 'jobType', headerName: 'Type', width: 140 },
    {
      field: 'status',
      headerName: 'Status',
      width: 130,
      renderCell: (p) => {
        const row = p.row as IngestJob;
        const polled = jobProgress[row.id];
        const label = ingestJobStatusLabel(row, polled);
        return <Chip size="small" label={label} color={statusColor(label)} />;
      },
    },
    {
      field: 'site',
      headerName: 'Source',
      flex: 1,
      valueGetter: (_v, row) => ingestJobSourceLabel(row as IngestJob),
    },
    {
      field: 'progress',
      headerName: 'Progress',
      width: 160,
      valueGetter: (_v, row) => {
        const polled = jobProgress[row.id];
        if (polled) {
          return `${polled.progressPercent}% — ${polled.progressLabel}`;
        }
        if (row.crawlCheckpoint) {
          return `${row.crawlCheckpoint.pagesCompleted}/${row.crawlCheckpoint.pagesQueued} pages`;
        }
        return row._count?.childJobs != null ? `${row._count.childJobs} children` : '—';
      },
    },
    {
      // P1X-3c: post-ingest processor status from sourceDocument.ingestProcessorRuns.
      field: 'processors',
      headerName: 'Post-ingest',
      width: 160,
      valueGetter: (_v, row) => processorRunsSummary(row as IngestJob),
      renderCell: (p) => {
        const row = p.row as IngestJob;
        const summary = processorRunsSummary(row);
        const detail = processorRunsDetail(row);
        if (summary === '—') return summary;
        const hasFailed = (row.sourceDocument?.ingestProcessorRuns ?? []).some(
          (r) => r.status.toUpperCase() === 'FAILED',
        );
        return (
          <Chip
            size="small"
            label={summary}
            color={hasFailed ? 'error' : 'success'}
            title={detail}
          />
        );
      },
    },
    {
      field: 'createdAt',
      headerName: 'Created',
      width: 180,
      valueFormatter: (v) => (v ? new Date(String(v)).toLocaleString() : '—'),
    },
    {
      field: 'actions',
      headerName: '',
      width: 120,
      sortable: false,
      renderCell: (p) => (
        <Button size="small" onClick={() => reingest(p.row.id)}>
          Re-ingest
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title={askableKnowledgePage.title}
        subtitle={askableKnowledgePage.subtitle}
        actionButton={
          <Button startIcon={<RefreshIcon />} onClick={() => void refresh()} disabled={loading}>
            Refresh
          </Button>
        }
      />

      {message && <Alert severity={message.type} sx={{ mb: 2 }}>{message.text}</Alert>}

      <Grid container spacing={2} sx={{ mb: 3 }}>
        {collections.map((c) => (
          <Grid key={c.id} size={{ xs: 12, sm: 6, md: 4 }}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="overline" color="text.secondary">{c.key}</Typography>
                <Typography variant="h6">{c.name}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {c.publication?.sourceDocumentCount ?? 0} docs · {c.publication?.sourceChunkCount ?? 0} chunks
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <FormControl sx={{ mb: 2, minWidth: 280 }}>
        <InputLabel>Target collection</InputLabel>
        <Select label="Target collection" value={collectionId} onChange={(e) => setCollectionId(e.target.value)}>
          {collections.map((c) => (
            <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>
          ))}
        </Select>
      </FormControl>

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
        <Tab label="Website crawl" />
        <Tab label="Single page" />
        <Tab label="Upload files" />
      </Tabs>

      {tab === 0 && (
        <Stack spacing={2} sx={{ maxWidth: 560, mb: 3 }}>
          <TextField
            label="Site root URL"
            value={siteUrl}
            onChange={(e) => setSiteUrl(e.target.value)}
            placeholder="https://example.com"
          />
          <FormControl>
            <InputLabel>Crawl mode</InputLabel>
            <Select label="Crawl mode" value={crawlMode} onChange={(e) => setCrawlMode(e.target.value as typeof crawlMode)}>
              {askableKnowledgePage.crawlModes.map((m) => (
                <MenuItem key={m.id} value={m.id}>
                  {m.label} — {m.description}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <Button variant="contained" disabled={!siteUrl.trim() || submitting} onClick={startCrawl}>
            Start crawl
          </Button>
        </Stack>
      )}

      {tab === 1 && (
        <Stack spacing={2} sx={{ maxWidth: 560, mb: 3 }}>
          <TextField
            label="Page URL"
            value={pageUrl}
            onChange={(e) => setPageUrl(e.target.value)}
            placeholder="https://example.com/about"
          />
          <Button variant="contained" disabled={!pageUrl.trim() || submitting} onClick={ingestSinglePage}>
            Ingest page
          </Button>
        </Stack>
      )}

      {tab === 2 && (
        <Box sx={{ mb: 3 }}>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            hidden
            onChange={(e) => uploadFiles(e.target.files)}
          />
          <Button
            variant="contained"
            startIcon={<CloudUploadIcon />}
            disabled={submitting}
            onClick={() => fileInputRef.current?.click()}
          >
            Choose files
          </Button>
        </Box>
      )}

      <Typography variant="h6" sx={{ mb: 1 }}>Ingestion jobs</Typography>
      <Box sx={{ width: '100%' }}>
        <DataGrid
          rows={jobs}
          columns={jobColumns}
          loading={loading}
          autoHeight
          pageSizeOptions={[10, 25]}
          initialState={{ pagination: { paginationModel: { pageSize: 10 } } }}
          disableRowSelectionOnClick
        />
      </Box>
    </>
  );
}
