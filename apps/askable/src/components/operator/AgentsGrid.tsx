"use client";

import * as React from 'react';
import { Box, Chip, Typography } from '@mui/material';
import { DataGrid, type GridColDef } from '@mui/x-data-grid';
import Link from 'next/link';

export type AgentRow = {
  id: string;
  name: string;
  type: string;
  status: string;
  configuration: Record<string, unknown> | null;
  updatedAt: string;
};

const columns: GridColDef[] = [
  {
    field: 'name',
    headerName: 'Name',
    flex: 1,
    renderCell: (p) => (
      <Link href={`/askable/playground?agentId=${encodeURIComponent(String(p.row.id))}`} style={{ textDecoration: 'none', color: 'inherit' }}>
        {p.value}
      </Link>
    ),
  },
  { field: 'id', headerName: 'ID', width: 200 },
  { field: 'type', headerName: 'Type', width: 120 },
  {
    field: 'status',
    headerName: 'Status',
    width: 110,
    renderCell: (p) => (
      <Chip
        size="small"
        label={String(p.value)}
        color={p.value === 'active' ? 'success' : 'default'}
      />
    ),
  },
  {
    field: 'role',
    headerName: 'Role',
    width: 140,
    valueGetter: (_v, row) => {
      const cfg = row.configuration;
      return typeof cfg?.role === 'string' ? cfg.role.replace(/_/g, ' ') : '—';
    },
  },
  {
    field: 'channel',
    headerName: 'Channel',
    width: 120,
    valueGetter: (_v, row) => {
      const cfg = row.configuration;
      return typeof cfg?.channelType === 'string' ? cfg.channelType : cfg?.agentType ?? '—';
    },
  },
  {
    field: 'updatedAt',
    headerName: 'Updated',
    width: 180,
    valueFormatter: (v) => (v ? new Date(String(v)).toLocaleString() : '—'),
  },
];

type AgentsGridProps = {
  agents: AgentRow[];
  loading?: boolean;
  pageSize?: number;
  emptyMessage?: React.ReactNode;
};

export function AgentsGrid({
  agents,
  loading = false,
  pageSize = 10,
  emptyMessage,
}: AgentsGridProps) {
  return (
    <Box sx={{ width: '100%' }}>
      <DataGrid
        rows={agents}
        columns={columns}
        loading={loading}
        autoHeight
        pageSizeOptions={[5, 10, 25]}
        initialState={{ pagination: { paginationModel: { pageSize } } }}
        disableRowSelectionOnClick
      />
      {!loading && !agents.length && emptyMessage && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
          {emptyMessage}
        </Typography>
      )}
    </Box>
  );
}
