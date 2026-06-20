'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import Skeleton from '@mui/material/Skeleton';
import Tooltip from '@mui/material/Tooltip';
import { genticIntegrationsPage } from '@/cms/gentic-dashboard';
import { vendorLabel } from '@/lib/gentic/integrations/categories';
import type { IntegrationSyncStateRow } from '@/lib/gentic/integrations/sync-state-dto';

function formatWhen(value: string | null): string {
  if (!value) return '—';
  return new Date(value).toLocaleString();
}

function syncStatus(row: IntegrationSyncStateRow): 'healthy' | 'error' | 'idle' {
  if (row.lastError) return 'error';
  if (row.lastSuccessAt) return 'healthy';
  return 'idle';
}

type IntegrationSyncStatesPanelProps = {
  syncStates: IntegrationSyncStateRow[];
  loading?: boolean;
  selectedConnectionId?: string | null;
};

export default function IntegrationSyncStatesPanel({
  syncStates,
  loading = false,
  selectedConnectionId = null,
}: IntegrationSyncStatesPanelProps) {
  const filtered = React.useMemo(() => {
    if (!selectedConnectionId) return syncStates;
    return syncStates.filter((row) => row.connectionId === selectedConnectionId);
  }, [selectedConnectionId, syncStates]);

  if (loading) {
    return (
      <Box sx={{ mb: 3 }}>
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} variant="rounded" height={40} sx={{ mb: 1 }} />
        ))}
      </Box>
    );
  }

  if (syncStates.length === 0) {
    return null;
  }

  return (
    <Card sx={{ mb: 3 }}>
      <CardContent>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
          <Box>
            <Typography variant="h6" gutterBottom>
              {genticIntegrationsPage.syncStatesTitle}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {genticIntegrationsPage.syncStatesSubtitle}
            </Typography>
          </Box>
          <Chip label={`${filtered.length} op${filtered.length === 1 ? '' : 's'}`} size="small" variant="outlined" />
        </Stack>

        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Connection</TableCell>
                <TableCell>Operation</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Last success</TableCell>
                <TableCell>Updated since</TableCell>
                <TableCell>Cursor</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filtered.map((row) => {
                const status = syncStatus(row);
                return (
                  <TableRow key={row.id} hover>
                    <TableCell>
                      {row.connectionDisplayName ??
                        vendorLabel(row.connectionVendor)}{' '}
                      <Typography component="span" variant="caption" color="text.secondary">
                        ({row.connectionVendor})
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>
                        {row.opId}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      {status === 'error' ? (
                        <Tooltip title={row.lastError ?? 'Sync error'}>
                          <Chip label="Error" color="error" size="small" />
                        </Tooltip>
                      ) : status === 'healthy' ? (
                        <Chip label="Synced" color="success" size="small" variant="outlined" />
                      ) : (
                        <Chip label="No runs" size="small" variant="outlined" />
                      )}
                    </TableCell>
                    <TableCell>{formatWhen(row.lastSuccessAt)}</TableCell>
                    <TableCell>{formatWhen(row.updatedSince)}</TableCell>
                    <TableCell>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{
                          display: 'block',
                          maxWidth: 180,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {row.cursor ?? '—'}
                      </Typography>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      </CardContent>
    </Card>
  );
}
