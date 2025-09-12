// @ts-nocheck
"use client";

import * as React from 'react';
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';
import SearchIcon from '@mui/icons-material/Search';
import FilterListIcon from '@mui/icons-material/FilterList';
import DownloadIcon from '@mui/icons-material/Download';
import CustomizedDataGrid from '../../components/CustomizedDataGrid';
import { GridColDef } from '@mui/x-data-grid';

export interface DataTableProps {
  title?: string;
  subtitle?: string;
  rows: any[];
  columns: GridColDef[];
  loading?: boolean;
  searchable?: boolean;
  filterable?: boolean;
  exportable?: boolean;
  onSearch?: (searchTerm: string) => void;
  onExport?: () => void;
  onFilter?: () => void;
  sx?: any;
}

export default function DataTable({
  title,
  subtitle,
  rows,
  columns,
  loading = false,
  searchable = true,
  filterable = true,
  exportable = true,
  onSearch,
  onExport,
  onFilter,
  sx,
}: DataTableProps) {
  const theme = useTheme();
  const [searchTerm, setSearchTerm] = React.useState('');

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setSearchTerm(value);
    onSearch?.(value);
  };

  const filteredRows = React.useMemo(() => {
    if (!searchTerm) return rows;
    
    return rows.filter((row) =>
      Object.values(row).some((value) =>
        String(value).toLowerCase().includes(searchTerm.toLowerCase())
      )
    );
  }, [rows, searchTerm]);

  return (
    <Box sx={{ width: '100%', ...sx }}>
      {(title || subtitle || searchable || filterable || exportable) && (
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
          sx={{ mb: 2, flexWrap: 'wrap', gap: 1 }}
        >
          <Box>
            {title && (
              <Typography
                variant="h6"
                component="h3"
                sx={{
                  fontSize: theme.sizing === 'dense' ? '1rem' : theme.sizing === 'compact' ? '0.875rem' : '1.125rem',
                  fontWeight: 600,
                }}
              >
                {title}
              </Typography>
            )}
            {subtitle && (
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{
                  fontSize: theme.sizing === 'compact' ? '0.75rem' : '0.875rem',
                }}
              >
                {subtitle}
              </Typography>
            )}
          </Box>
          
          <Stack direction="row" spacing={1} alignItems="center">
            {searchable && (
              <TextField
                size="small"
                placeholder="Search..."
                value={searchTerm}
                onChange={handleSearchChange}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon fontSize="small" />
                    </InputAdornment>
                  ),
                }}
                sx={{
                  minWidth: 200,
                  ...(theme.sizing === 'compact' && {
                    '& .MuiInputBase-root': {
                      fontSize: '0.875rem',
                    },
                  }),
                }}
              />
            )}
            
            {filterable && (
              <Button
                variant="outlined"
                size="small"
                startIcon={<FilterListIcon />}
                onClick={onFilter}
                sx={{
                  ...(theme.sizing === 'compact' && {
                    fontSize: '0.875rem',
                    py: 0.5,
                  }),
                }}
              >
                Filter
              </Button>
            )}
            
            {exportable && (
              <Button
                variant="outlined"
                size="small"
                startIcon={<DownloadIcon />}
                onClick={onExport}
                sx={{
                  ...(theme.sizing === 'compact' && {
                    fontSize: '0.875rem',
                    py: 0.5,
                  }),
                }}
              >
                Export
              </Button>
            )}
          </Stack>
        </Stack>
      )}
      
      <Box sx={{ height: 400, width: '100%' }}>
        <CustomizedDataGrid
          rows={filteredRows}
          columns={columns}
        />
      </Box>
    </Box>
  );
} 