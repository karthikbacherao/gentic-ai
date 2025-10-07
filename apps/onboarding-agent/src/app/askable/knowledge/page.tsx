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
  try {
    // Get user's tenantId from session
    const sessionResponse = await fetch('/api/auth/session', {
      headers: authHeaders,
    });
    
    if (!sessionResponse.ok) {
      console.log('❌ Failed to get session for discovered URLs');
      return [];
    }
    
    const sessionData = await sessionResponse.json();
    const tenantId = sessionData?.user?.tenantId;
    
    if (!tenantId) {
      console.log('❌ No tenantId found in session');
      return [];
    }
    
    console.log('🔍 Fetching discovered URLs for tenantId:', tenantId);
    
    // Call knowledge source API to get websites with discovered URLs
    const knowledgeSourceUrl = process.env.NEXT_PUBLIC_KNOWLEDGE_SOURCE_BASE_URL || 'http://localhost:3001';
    const response = await fetch(`${knowledgeSourceUrl}/api/websites?tenantId=${encodeURIComponent(tenantId)}`, {
      headers: {
        'Content-Type': 'application/json',
      },
    });
    
    if (!response.ok) {
      console.log('❌ Failed to fetch websites from knowledge source:', response.status);
      return [];
    }
    
    const data = await response.json();
    
    if (!data.success || !data.websites) {
      console.log('❌ Invalid response from knowledge source:', data);
      return [];
    }
    
    // Flatten all discovered URLs from all websites
    const allDiscoveredUrls: DiscoveredUrl[] = [];
    
    for (const website of data.websites) {
      if (website.discoveredUrls && Array.isArray(website.discoveredUrls)) {
        for (const url of website.discoveredUrls) {
          // Map knowledge source status to our UI status
          let mappedStatus: 'discovered' | 'processing' | 'ready' | 'error' = 'discovered';
          switch (url.status?.toUpperCase()) {
            case 'DISCOVERED':
              mappedStatus = 'discovered';
              break;
            case 'PROCESSING':
              mappedStatus = 'processing';
              break;
            case 'INDEXED':
              mappedStatus = 'ready';
              break;
            case 'ERROR':
              mappedStatus = 'error';
              break;
            default:
              mappedStatus = 'discovered';
          }
          
          allDiscoveredUrls.push({
            id: url.id,
            url: url.url,
            status: mappedStatus,
            isEnabled: Boolean(url.isEnabled),
            lastSeen: url.lastIndexed || new Date().toISOString(),
          });
        }
      }
    }
    
    // Sort by lastSeen descending
    allDiscoveredUrls.sort((a, b) => {
      const dateA = new Date(a.lastSeen || 0).getTime();
      const dateB = new Date(b.lastSeen || 0).getTime();
      return dateB - dateA;
    });
    
    console.log('✅ Found', allDiscoveredUrls.length, 'discovered URLs');
    return allDiscoveredUrls;
    
  } catch (error) {
    console.error('❌ Error fetching discovered URLs:', error);
    return [];
  }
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
    { field: 'actions', headerName: 'Actions', width: 200, sortable: false, filterable: false, renderCell: (p) => (
      <Box sx={{ display: 'flex', gap: 1 }}>
        <Button size="small" variant={p.row.isEnabled ? 'outlined' : 'contained'} color={p.row.isEnabled ? 'warning' : 'primary'} onClick={async () => {
          const next = !p.row.isEnabled;
          setDiscovered((prev) => prev.map((x) => (x.id === p.row.id ? { ...x, isEnabled: next } : x)));
          
          try {
            // Update the URL status in knowledge source
            const knowledgeSourceUrl = process.env.NEXT_PUBLIC_KNOWLEDGE_SOURCE_BASE_URL || 'http://localhost:3001';
            const response = await fetch(`${knowledgeSourceUrl}/api/urls/${p.row.id}/toggle`, {
              method: 'PATCH',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({ isEnabled: next }),
            });
            
            if (!response.ok) {
              console.error('Failed to update URL status:', response.status);
              // Revert the UI change
              setDiscovered((prev) => prev.map((x) => (x.id === p.row.id ? { ...x, isEnabled: !next } : x)));
            }
          } catch (error) {
            console.error('Error updating URL status:', error);
            // Revert the UI change
            setDiscovered((prev) => prev.map((x) => (x.id === p.row.id ? { ...x, isEnabled: !next } : x)));
          }
        }}>
          {p.row.isEnabled ? 'Disable' : 'Enable'}
        </Button>
        
        {p.row.isEnabled && (
          <Button size="small" variant="outlined" color="secondary" onClick={async () => {
            try {
              // Trigger reindexing via askable API
              const response = await fetch('/api/knowledge/v2/reindex', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  ...getAuthHeaders(),
                },
                body: JSON.stringify({ urlId: p.row.id }),
              });
              
              if (response.ok) {
                // Update status to processing
                setDiscovered((prev) => prev.map((x) => (x.id === p.row.id ? { ...x, status: 'processing' } : x)));
              } else {
                console.error('Failed to trigger reindexing:', response.status);
              }
            } catch (error) {
              console.error('Error triggering reindexing:', error);
            }
          }}>
            Reindex
          </Button>
        )}
      </Box>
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


