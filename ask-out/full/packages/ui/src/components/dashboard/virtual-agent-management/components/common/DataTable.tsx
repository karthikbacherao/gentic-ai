// @ts-nocheck
import React from 'react';
import { DataGrid, GridColDef } from '@mui/x-data-grid';
import { Box, Paper, Typography } from '@mui/material';

interface DataTableProps {
  rows: any[];
  columns: GridColDef[];
  title?: string;
  loading?: boolean;
  pageSize?: number;
  pageSizeOptions?: number[];
  spacing?: 'compact' | 'dense' | 'standard';
  onRowClick?: (params: any) => void;
}

const DataTable: React.FC<DataTableProps> = ({
  rows = [],
  columns = [],
  title,
  loading = false,
  pageSize = 10,
  pageSizeOptions = [5, 10, 25, 50],
  spacing = 'standard',
  onRowClick,
}) => {
  const getSpacingValue = () => {
    switch (spacing) {
      case 'compact':
        return { height: 400, density: 'compact' as const };
      case 'dense':
        return { height: 450, density: 'standard' as const };
      case 'standard':
      default:
        return { height: 500, density: 'comfortable' as const };
    }
  };

  const spacingConfig = getSpacingValue();

  return (
    <Paper 
      elevation={0} 
      sx={{ 
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 2,
        overflow: 'hidden',
      }}
    >
      {title && (
        <Box sx={{ p: spacing === 'compact' ? 1.5 : 2, borderBottom: '1px solid', borderColor: 'divider' }}>
          <Typography 
            variant="h6" 
            sx={{ 
              fontSize: spacing === 'compact' ? '1rem' : '1.25rem',
              fontWeight: 600,
            }}
          >
            {title}
          </Typography>
        </Box>
      )}
      
      <Box sx={{ height: spacingConfig.height, width: '100%' }}>
        {rows.length > 0 && columns.length > 0 ? (
          <DataGrid
            rows={rows}
            columns={columns}
            loading={loading}
            checkboxSelection
            disableRowSelectionOnClick
            density={spacingConfig.density}
            onRowClick={onRowClick}
            initialState={{
              pagination: { paginationModel: { pageSize } },
            }}
            pageSizeOptions={pageSizeOptions}
            getRowClassName={(params) =>
              params.indexRelativeToCurrentPage % 2 === 0 ? 'even' : 'odd'
            }
            sx={{
              border: 'none',
              '& .MuiDataGrid-cell': {
                borderBottom: '1px solid',
                borderColor: 'divider',
              },
              '& .MuiDataGrid-columnHeaders': {
                borderBottom: '2px solid',
                borderColor: 'divider',
                backgroundColor: 'background.paper',
              },
              '& .MuiDataGrid-footerContainer': {
                borderTop: '1px solid',
                borderColor: 'divider',
              },
            }}
          />
        ) : (
          <Box
            sx={{
              height: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'text.secondary',
            }}
          >
            <Typography variant="body2">
              {loading ? 'Loading...' : 'No data available'}
            </Typography>
          </Box>
        )}
      </Box>
    </Paper>
  );
};

export default DataTable; 