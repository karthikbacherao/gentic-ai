// @ts-nocheck
"use client";

import * as React from 'react';
import { DataGrid, GridColDef, GridRenderCellParams } from '@mui/x-data-grid';
import { Box, IconButton, Menu, MenuItem, Switch, Typography, Stack } from '@mui/material';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import LanguageIcon from '@mui/icons-material/Language';
import DescriptionIcon from '@mui/icons-material/Description';
import StatusChip from './StatusChip';

export type KnowledgeSource = {
  id: number | string;
  name: string;
  type: 'URL' | 'File';
  status: 'Ready' | 'Processing' | 'Error';
  lastIndexed: string;
  isEnabled: boolean;
};

export default function KnowledgeSourceTable({ sources, onToggleEnabled }: { sources: KnowledgeSource[]; onToggleEnabled?: (id: KnowledgeSource['id'], next: boolean) => void; }) {
  const [menuAnchor, setMenuAnchor] = React.useState<null | HTMLElement>(null);
  const [menuRowId, setMenuRowId] = React.useState<null | string | number>(null);

  const openMenu = (event: React.MouseEvent<HTMLButtonElement>, id: KnowledgeSource['id']) => {
    setMenuRowId(id);
    setMenuAnchor(event.currentTarget);
  };
  const closeMenu = () => {
    setMenuRowId(null);
    setMenuAnchor(null);
  };

  const columns: GridColDef[] = [
    {
      field: 'name',
      headerName: 'Source',
      flex: 1,
      renderCell: (params: GridRenderCellParams) => (
        <Stack direction="row" spacing={1} alignItems="center" sx={{ width: '100%' }}>
          {params.row.type === 'URL' ? <LanguageIcon fontSize="small" /> : <DescriptionIcon fontSize="small" />}
          <Typography variant="body2" noWrap>{params.value}</Typography>
        </Stack>
      ),
    },
    {
      field: 'status',
      headerName: 'Status',
      width: 140,
      renderCell: (params: GridRenderCellParams) => <Box sx={{ display: 'flex', alignItems: 'center', height: 1 }}><StatusChip status={params.value} /></Box>,
    },
    {
      field: 'lastIndexed',
      headerName: 'Last Indexed',
      width: 200,
      valueGetter: (p) => new Date(p.value as string),
      renderCell: (params: GridRenderCellParams<Date>) => (
        <Typography variant="body2">{params.value?.toLocaleString?.() ?? ''}</Typography>
      ),
      sortComparator: (v1: any, v2: any) => new Date(v1).getTime() - new Date(v2).getTime(),
    },
    {
      field: 'isEnabled',
      headerName: 'Enabled',
      width: 120,
      renderCell: (params: GridRenderCellParams<boolean>) => (
        <Box sx={{ display: 'flex', alignItems: 'center', height: 1 }}>
          <Switch
            checked={Boolean(params.value)}
            onChange={(e) => onToggleEnabled?.(params.row.id, e.target.checked)}
            inputProps={{ 'aria-label': 'Enable knowledge source' }}
          />
        </Box>
      ),
      sortable: false,
      filterable: false,
    },
    {
      field: 'actions',
      headerName: 'Actions',
      width: 100,
      renderCell: (params: GridRenderCellParams) => (
        <Box sx={{ display: 'flex', alignItems: 'center', height: 1 }}>
          <IconButton size="small" onClick={(e) => openMenu(e as any, params.row.id)}>
            <MoreVertIcon />
          </IconButton>
        </Box>
      ),
      sortable: false,
      filterable: false,
    },
  ];

  return (
    <Box sx={{ width: '100%' }}>
      <DataGrid
        rows={sources}
        columns={columns}
        pageSizeOptions={[5, 10, 25]}
        initialState={{ pagination: { paginationModel: { pageSize: 10, page: 0 } } }}
        disableRowSelectionOnClick
        rowHeight={44}
        columnHeaderHeight={44}
        sx={{
          '& .MuiDataGrid-cell': { display: 'flex', alignItems: 'center' },
          '& .MuiDataGrid-row': { alignItems: 'center' },
          '& .MuiDataGrid-columnHeaders': { alignItems: 'center' },
        }}
      />

      <Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={closeMenu}>
        <MenuItem onClick={closeMenu}>Re-index</MenuItem>
        <MenuItem onClick={closeMenu} sx={{ color: 'error.main' }}>Delete</MenuItem>
      </Menu>
    </Box>
  );
}


