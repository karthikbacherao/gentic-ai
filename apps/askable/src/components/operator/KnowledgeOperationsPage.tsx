"use client";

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
import { adminFetch } from '@/lib/admin/admin-fetch';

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
  crawlCheckpoint?: {
    siteRootUrl: string;
    pagesQueued: number;
    pagesCompleted: number;
  } | null;
  _count?: { childJobs: number };
};

function statusColor(status: string): 'default' | 'success' | 'warning' | 'error' {
  const s = status.toUpperCase();
  if (s === 'SUCCEEDED' || s === 'COMPLETED') return 'success';
  if (s === 'FAILED') return 'error';
  if (s === 'RUNNING' || s === 'QUEUED') return 'warning';
  return 'default';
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
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    setCollectionId('');
    setSiteUrl('');
    setPageUrl('');
  }, [activeTenantId]);

  const refresh = React.useCallback(async () => {
    const headers = getAuthHeaders();
    if (!headers.Authorization) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [colData, jobData] = await Promise.all([
        adminFetch<{ collections: Collection[] }>('/api/askable/admin/knowledge/collections', headers),
        adminFetch<{ jobs: IngestJob[] }>('/api/askable/admin/knowledge/jobs?parentOnly=1&limit=50', headers),
      ]);
      setCollections(colData.collections ?? []);
      setJobs(jobData.jobs ?? []);
      const defaultCol = colData.collections?.find((c) => c.isDefault);
      setCollectionId(defaultCol?.id ?? colData.collections?.[0]?.id ?? '');
    } catch (e) {
      setMessage({ type: 'error', text: e instanceof Error ? e.message : 'Failed to load' });
    } finally {
      setLoading(false);
    }
  }, [getAuthHeaders, activeTenantId]);

  React.useEffect(() => {
    refresh();
  }, [refresh]);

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
      for (const file of Array.from(files)) {
        const form = new FormData();
        form.append('file', file);
        if (collectionId) form.append('knowledgeCollectionId', collectionId);
        await adminFetch('/api/askable/admin/knowledge/uploads', getAuthHeaders(), {
          method: 'POST',
          body: form,
        });
      }
      setMessage({ type: 'success', text: `Uploaded ${files.length} file(s)` });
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
        body: JSON.stringify({ jobId }),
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
      renderCell: (p) => (
        <Chip size="small" label={String(p.value)} color={statusColor(String(p.value))} />
      ),
    },
    {
      field: 'site',
      headerName: 'Site / URL',
      flex: 1,
      valueGetter: (_v, row) => row.crawlCheckpoint?.siteRootUrl ?? '—',
    },
    {
      field: 'progress',
      headerName: 'Pages',
      width: 100,
      valueGetter: (_v, row) =>
        row.crawlCheckpoint
          ? `${row.crawlCheckpoint.pagesCompleted}/${row.crawlCheckpoint.pagesQueued}`
          : row._count?.childJobs ?? '—',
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
          <Button startIcon={<RefreshIcon />} onClick={refresh} disabled={loading}>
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
