"use client";

import * as React from 'react';
import { Button, Skeleton, Stack } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { KnowledgeSourceTable, PageHeader, AddSourceDialog, type KnowledgeSource } from '@repo/ui/dashboard';
import { useAuth } from '@/contexts/AuthContext';

async function listKnowledgeSources(authHeaders: Record<string, string> = {}): Promise<KnowledgeSource[]> {
  const res = await fetch('/api/db/ops?table=askb-knowledge-sources&operation=list', { 
    cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders
    }
  });
  const json = await res.json();
  if (json?.success && Array.isArray(json.data)) {
    return json.data.map((r: any) => ({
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

export default function KnowledgePage() {
  const { getAuthHeaders } = useAuth();
  const [rows, setRows] = React.useState<KnowledgeSource[]>([]);
  const [open, setOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(true);

  const refresh = React.useCallback(async () => {
    setLoading(true);
    try {
      const authHeaders = getAuthHeaders();
      // Only make API calls if we have auth headers
      if (Object.keys(authHeaders).length === 0) {
        setLoading(false);
        return;
      }
      
      const data = await listKnowledgeSources(authHeaders);
      setRows(data);
    } catch (error) {
      console.error('Error refreshing knowledge sources:', error);
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [getAuthHeaders]);

  React.useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <>
      <PageHeader
        title="Knowledge Sources"
        actionButton={<Button variant="contained" startIcon={<AddIcon />} onClick={() => setOpen(true)}>Add Source</Button>}
      />
      {loading ? (
        <Stack spacing={1}>
          <Skeleton variant="rounded" height={36} />
          <Skeleton variant="rounded" height={420} />
        </Stack>
      ) : (
        <KnowledgeSourceTable
          sources={rows}
          onToggleEnabled={async (id, next) => {
            setRows((prev) => prev.map((r) => (r.id === id ? { ...r, isEnabled: next } : r)));
            await fetch('/api/db/ops', {
              method: 'POST',
              headers: { 
                'Content-Type': 'application/json',
                ...getAuthHeaders()
              },
              body: JSON.stringify({
                operation: 'update',
                table: 'askb-knowledge-sources',
                where: { id },
                data: { isEnabled: next },
              }),
            });
          }}
        />
      )}
      <AddSourceDialog
        open={open}
        onClose={() => setOpen(false)}
        onAdd={(payload) => {
          // Persist to DB, then refresh
          fetch('/api/db/ops', {
            method: 'POST',
            headers: { 
              'Content-Type': 'application/json',
              ...getAuthHeaders()
            },
            body: JSON.stringify({
              operation: 'create',
              table: 'askb-knowledge-sources',
              data: {
                name: payload.value,
                type: payload.type,
                status: 'Processing',
                isEnabled: true,
                source: payload.type === 'URL' ? { url: payload.value } : { filename: payload.value },
              },
            }),
          }).then(() => refresh());
        }}
      />
    </>
  );
}


