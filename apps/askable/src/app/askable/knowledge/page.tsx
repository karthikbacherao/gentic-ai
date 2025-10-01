"use client";

import * as React from 'react';
import { Box, Button, Card, CardContent, Grid, Skeleton, Stack, Typography } from '@mui/material';
import { DataGrid, GridColDef, GridRenderCellParams } from '@mui/x-data-grid';
import AddIcon from '@mui/icons-material/Add';
import { KnowledgeSourceTable, PageHeader, AddSourceDialog, type KnowledgeSource } from '@repo/ui/dashboard';
import { useAuth } from '@/contexts/AuthContext';
import { askbKnowledgeSources, askbDiscoveredUrls } from '@/lib/db/operations';

async function listKnowledgeSources(authHeaders: Record<string, string> = {}): Promise<KnowledgeSource[]> {
  const json = await askbKnowledgeSources.list({}, authHeaders);
  if (Array.isArray(json)) {
    return json.map((r: any) => ({
      id: r.id,
      name: r.name,
      type: (r.type === 'File' ? 'File' : 'URL') as KnowledgeSource['type'],
      status: (r.status === 'Ready' ? 'Ready' : r.status === 'Error' ? 'Error' : 'Processing') as KnowledgeSource['status'],
      lastIndexed: r.lastIndexed ?? r.updatedAt ?? new Date().toISOString(),
      isEnabled: r.isEnabled ?? true,
    }));
  }
  return [];
}

type DiscoveredUrl = { id: string; url: string; status: 'discovered' | 'processing' | 'ready' | 'error'; isEnabled: boolean; lastSeen?: string };

async function listDiscovered(authHeaders: Record<string, string> = {}): Promise<DiscoveredUrl[]> {
  const rows = await askbDiscoveredUrls.list({ orderBy: { lastSeen: 'desc' }, take: 200 }, authHeaders);
  if (Array.isArray(rows)) {
    return rows.map((r: any) => ({ id: r.id, url: r.url, status: r.status, isEnabled: Boolean(r.isEnabled), lastSeen: r.lastSeen || r.updatedAt }));
  }
  return [];
}

export default function KnowledgePage() {
  const { getAuthHeaders } = useAuth();
  const [primary, setPrimary] = React.useState<KnowledgeSource[]>([]);
  const [discovered, setDiscovered] = React.useState<DiscoveredUrl[]>([]);
  const [open, setOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [addingSource, setAddingSource] = React.useState(false);
  const [addSourceMessage, setAddSourceMessage] = React.useState<string | null>(null);

  const refresh = React.useCallback(async () => {
    setLoading(true);
    try {
      const headers = getAuthHeaders();
      const [p, d] = await Promise.all([
        listKnowledgeSources(headers),
        listDiscovered(headers),
      ]);
      setPrimary(p);
      setDiscovered(d);
    } finally {
      setLoading(false);
    }
  }, [getAuthHeaders]);

  React.useEffect(() => {
    refresh();
  }, [refresh]);

  const stats = React.useMemo(() => {
    const totalPrimary = primary.length;
    const readyPrimary = primary.filter((s) => s.status === 'Ready').length;
    const totalDiscovered = discovered.length;
    const enabledDiscovered = discovered.filter((d) => d.isEnabled).length;
    return { totalPrimary, readyPrimary, totalDiscovered, enabledDiscovered };
  }, [primary, discovered]);

  const discoveredColumns: GridColDef[] = [
    { field: 'url', headerName: 'URL', flex: 1, renderCell: (p: GridRenderCellParams) => (
      <Typography variant="body2" noWrap sx={{ maxWidth: '100%' }}>{p.value}</Typography>
    )},
    { field: 'status', headerName: 'Status', width: 140 },
    { field: 'isEnabled', headerName: 'Enabled', width: 120, renderCell: (p: GridRenderCellParams) => (
      <Typography variant="body2">{p.value ? 'Yes' : 'No'}</Typography>
    )},
    { field: 'actions', headerName: 'Actions', width: 120, sortable: false, filterable: false, renderCell: (p) => (
      <Button size="small" variant={p.row.isEnabled ? 'outlined' : 'contained'} color={p.row.isEnabled ? 'warning' : 'primary'} onClick={async () => {
        const next = !p.row.isEnabled;
        setDiscovered((prev) => prev.map((x) => (x.id === p.row.id ? { ...x, isEnabled: next } : x)));
        await askbDiscoveredUrls.update(String(p.row.id), { isEnabled: next }, getAuthHeaders());
      }}>
        {p.row.isEnabled ? 'Disable' : 'Enable'}
      </Button>
    )},
  ];

  return (
    <>
      <PageHeader
        title="Knowledge Sources"
        actionButton={<Button variant="contained" startIcon={<AddIcon />} onClick={() => setOpen(true)}>Add Source</Button>}
      />

      {loading ? (
        <Stack spacing={2}>
          <Skeleton variant="rounded" height={80} />
          <Skeleton variant="rounded" height={36} />
          <Skeleton variant="rounded" height={420} />
        </Stack>
      ) : (
        <Stack spacing={3}>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Card variant="outlined"><CardContent>
                <Typography variant="overline" color="text.secondary">Primary Sources</Typography>
                <Typography variant="h5">{stats.totalPrimary}</Typography>
              </CardContent></Card>
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Card variant="outlined"><CardContent>
                <Typography variant="overline" color="text.secondary">Ready</Typography>
                <Typography variant="h5">{stats.readyPrimary}</Typography>
              </CardContent></Card>
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Card variant="outlined"><CardContent>
                <Typography variant="overline" color="text.secondary">Discovered URLs</Typography>
                <Typography variant="h5">{stats.totalDiscovered}</Typography>
              </CardContent></Card>
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Card variant="outlined"><CardContent>
                <Typography variant="overline" color="text.secondary">Enabled URLs</Typography>
                <Typography variant="h5">{stats.enabledDiscovered}</Typography>
              </CardContent></Card>
            </Grid>
          </Grid>

          <Box>
            <Typography variant="h6" sx={{ mb: 1 }}>Primary Knowledge Sources</Typography>
            <Box sx={{ '& .MuiTableCell-root': { py: 0.75, verticalAlign: 'middle' }, '& .MuiTableRow-root': { height: 44 } }}>
              <KnowledgeSourceTable
                sources={primary}
                onToggleEnabled={async (id, next) => {
                  setPrimary((prev) => prev.map((r) => (r.id === id ? { ...r, isEnabled: next } : r)));
                  await askbKnowledgeSources.update(String(id), { isEnabled: next }, getAuthHeaders());
                }}
              />
            </Box>
          </Box>

          <Box>
            <Typography variant="h6" sx={{ mb: 1 }}>Discovered URLs</Typography>
            <Box sx={{ width: '100%' }}>
              <DataGrid
                rows={discovered}
                columns={discoveredColumns}
                pageSizeOptions={[5, 10, 25]}
                initialState={{ pagination: { paginationModel: { pageSize: 10, page: 0 } } }}
                rowHeight={44}
                columnHeaderHeight={44}
                autoHeight
                disableRowSelectionOnClick
                sx={{ '& .MuiDataGrid-cell': { display: 'flex', alignItems: 'center' } }}
              />
            </Box>
          </Box>
        </Stack>
      )}

      <AddSourceDialog
        open={open}
        loading={addingSource}
        message={addSourceMessage}
        onClose={() => {
          setOpen(false);
          setAddSourceMessage(null);
        }}
        onAdd={async (payload) => {
          setAddingSource(true);
          setAddSourceMessage(null);
          
          try {
            // For URL sources, trigger indexing in knowledge source
            if (payload.type === 'URL') {
              setAddSourceMessage('Triggering website indexing...');
              
              const authHeaders = getAuthHeaders();
              console.log('🔍 Knowledge page - Auth headers for indexing:', authHeaders);
              
              const response = await fetch('/api/knowledge/v2/index', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  ...authHeaders,
                },
                body: JSON.stringify({ url: payload.value }),
              });
              
              const data = await response.json();
              
              if (data.success) {
                setAddSourceMessage('Website indexing job queued successfully!');
                
                // Also create the knowledge source record locally
                await askbKnowledgeSources.create({
                  name: payload.value,
                  type: payload.type,
                  status: 'Processing',
                  isEnabled: true,
                  source: { url: payload.value },
                }, getAuthHeaders());
                
                // Refresh the data
                await refresh();
                
                // Close dialog after a short delay
                setTimeout(() => {
                  setOpen(false);
                  setAddSourceMessage(null);
                }, 2000);
              } else {
                console.error('Failed to index URL:', data.error);
                setAddSourceMessage(`Error: ${data.error}`);
                
                // Still create the local record but with error status
                await askbKnowledgeSources.create({
                  name: payload.value,
                  type: payload.type,
                  status: 'Error',
                  isEnabled: true,
                  source: { url: payload.value },
                }, getAuthHeaders());
                await refresh();
              }
            } else {
              setAddSourceMessage('Adding file source...');
              
              // For file sources, just create the local record
              await askbKnowledgeSources.create({
                name: payload.value,
                type: payload.type,
                status: 'Processing',
                isEnabled: true,
                source: { filename: payload.value },
              }, getAuthHeaders());
              
              setAddSourceMessage('File source added successfully!');
              await refresh();
              
              // Close dialog after a short delay
              setTimeout(() => {
                setOpen(false);
                setAddSourceMessage(null);
              }, 1500);
            }
          } catch (error) {
            console.error('Error adding knowledge source:', error);
            setAddSourceMessage('Error adding knowledge source');
            
            // Create record with error status
            await askbKnowledgeSources.create({
              name: payload.value,
              type: payload.type,
              status: 'Error',
              isEnabled: true,
              source: payload.type === 'URL' ? { url: payload.value } : { filename: payload.value },
            }, getAuthHeaders());
            await refresh();
          } finally {
            setAddingSource(false);
          }
        }}
      />
    </>
  );
}


