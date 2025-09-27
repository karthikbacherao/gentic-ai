'use client';
import React, { useState, useEffect } from 'react';
import {
  DataGrid,
  GridColDef,
  GridRowModel,
  GridToolbar,
  GridToolbarContainer,
  GridToolbarColumnsButton,
  GridToolbarFilterButton,
  GridToolbarExport,
  GridToolbarDensitySelector,
  GridToolbarQuickFilter,
  GridActionsCellItem,
  GridRowModes,
  GridRowEditStopReasons,
} from '@mui/x-data-grid';
import { Button, Box, BoxProps } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/DeleteOutlined';
import SaveIcon from '@mui/icons-material/Save';
import CancelIcon from '@mui/icons-material/Close';
import { DataTableCustomizations } from './customizations';

export interface DataTableProps {
  /**
   * The variant of the data table
   * @default 'standard'
   */
  variant?: 'standard' | 'compact' | 'dense' | 'elevated';
  /**
   * The data rows to display
   */
  rows: GridRowModel[];
  /**
   * The column definitions
   */
  columns: GridColDef[];
  /**
   * Whether to show the toolbar
   * @default true
   */
  showToolbar?: boolean;
  /**
   * Whether to show the custom add button
   * @default false
   */
  showAddButton?: boolean;
  /**
   * Whether to enable row editing
   * @default false
   */
  editable?: boolean;
  /**
   * Whether to enable row selection
   * @default false
   */
  selectable?: boolean;
  /**
   * Whether to show pagination
   * @default true
   */
  pagination?: boolean;
  /**
   * Number of rows per page
   * @default 10
   */
  pageSize?: number;
  /**
   * Available page sizes
   * @default [10, 25, 50, 100]
   */
  pageSizeOptions?: number[];
  /**
   * Whether to show loading state
   * @default false
   */
  loading?: boolean;
  /**
   * Custom toolbar content
   */
  toolbarContent?: React.ReactNode;
  /**
   * Callback when a row is added
   */
  onRowAdd?: (newRow: GridRowModel) => void;
  /**
   * Callback when a row is updated
   */
  onRowUpdate?: (updatedRow: GridRowModel) => void;
  /**
   * Callback when a row is deleted
   */
  onRowDelete?: (deletedRow: GridRowModel) => void;
  /**
   * Additional styles for the container
   */
  containerSx?: BoxProps['sx'];
}

const defaultProps = {
  variant: 'standard' as const,
  showToolbar: true,
  showAddButton: false,
  editable: false,
  selectable: false,
  pagination: true,
  pageSize: 10,
  pageSizeOptions: [10, 25, 50, 100],
  loading: false,
};

export const DataTable: React.FC<DataTableProps> = (props) => {
  const {
    variant = defaultProps.variant,
    rows: initialRows,
    columns: initialColumns,
    showToolbar = defaultProps.showToolbar,
    showAddButton = defaultProps.showAddButton,
    editable = defaultProps.editable,
    selectable = defaultProps.selectable,
    pagination = defaultProps.pagination,
    pageSize = defaultProps.pageSize,
    pageSizeOptions = defaultProps.pageSizeOptions,
    loading = defaultProps.loading,
    toolbarContent,
    onRowAdd,
    onRowUpdate,
    onRowDelete,
    containerSx,
  } = props;

  const [rows, setRows] = useState<GridRowModel[]>(initialRows);
  const [rowModesModel, setRowModesModel] = useState({});

  const customizations = DataTableCustomizations[variant] || DataTableCustomizations.common;

  useEffect(() => {
    setRows(initialRows);
  }, [initialRows]);

  const handleAddRow = () => {
    const newId = Math.max(...rows.map(row => row.id), 0) + 1;
    const newRow = { id: newId, isNew: true };
    setRows([...rows, newRow]);
    setRowModesModel({ ...rowModesModel, [newId]: { mode: GridRowModes.Edit, fieldToFocus: Object.keys(initialColumns[0] || {})[0] } });
    onRowAdd?.(newRow);
  };

  const handleEditClick = (id: string | number) => () => {
    setRowModesModel({ ...rowModesModel, [id]: { mode: GridRowModes.Edit } });
  };

  const handleSaveClick = (id: string | number) => () => {
    setRowModesModel({ ...rowModesModel, [id]: { mode: GridRowModes.View } });
  };

  const handleDeleteClick = (id: string | number) => () => {
    const deletedRow = rows.find(row => row.id === id);
    setRows(rows.filter(row => row.id !== id));
    onRowDelete?.(deletedRow);
  };

  const handleCancelClick = (id: string | number) => () => {
    setRowModesModel({
      ...rowModesModel,
      [id]: { mode: GridRowModes.View, ignoreModifications: true },
    });

    const editedRow = rows.find(row => row.id === id);
    if (editedRow?.isNew) {
      setRows(rows.filter(row => row.id !== id));
    }
  };

  const processRowUpdate = (newRow: GridRowModel) => {
    const updatedRow = { ...newRow, isNew: false };
    setRows(rows.map(row => row.id === newRow.id ? updatedRow : row));
    onRowUpdate?.(updatedRow);
    return updatedRow;
  };

  const handleRowEditStop = (params: any, event: any) => {
    if (params.reason === GridRowEditStopReasons.rowFocusOut) {
      event.defaultMuiPrevented = true;
    }
  };

  const handleRowModesModelChange = (newRowModesModel: any) => {
    setRowModesModel(newRowModesModel);
  };

  // Add action columns if editable
  const columns = [...initialColumns];
  if (editable) {
    columns.push({
      field: 'actions',
      type: 'actions',
      headerName: 'Actions',
      width: 100,
      cellClassName: 'actions',
      getActions: ({ id }) => {
        const isInEditMode = rowModesModel[id]?.mode === GridRowModes.Edit;

        if (isInEditMode) {
          return [
            <GridActionsCellItem
              icon={<SaveIcon />}
              label="Save"
              onClick={handleSaveClick(id)}
            />,
            <GridActionsCellItem
              icon={<CancelIcon />}
              label="Cancel"
              className="textPrimary"
              onClick={handleCancelClick(id)}
              color="inherit"
            />,
          ];
        }

        return [
          <GridActionsCellItem
            icon={<EditIcon />}
            label="Edit"
            className="textPrimary"
            onClick={handleEditClick(id)}
            color="inherit"
          />,
          <GridActionsCellItem
            icon={<DeleteIcon />}
            label="Delete"
            onClick={handleDeleteClick(id)}
            color="inherit"
          />,
        ];
      },
    });
  }

  const CustomToolbar = () => (
    <GridToolbarContainer sx={customizations.toolbar}>
      {showAddButton && (
        <Button
          size="small"
          variant="contained"
          color="primary"
          startIcon={<AddIcon />}
          onClick={handleAddRow}
          sx={customizations.addButton}
        >
          Add Row
        </Button>
      )}
      {toolbarContent}
      <GridToolbarColumnsButton />
      <GridToolbarFilterButton />
      <GridToolbarDensitySelector />
      <Box sx={{ flexGrow: 1 }} />
      <GridToolbarQuickFilter />
      <GridToolbarExport />
    </GridToolbarContainer>
  );

  return (
    <Box sx={{ height: 400, width: '100%', ...containerSx }}>
      <DataGrid
        rows={rows}
        columns={columns}
        editMode="row"
        rowModesModel={rowModesModel}
        onRowModesModelChange={handleRowModesModelChange}
        onRowEditStop={handleRowEditStop}
        processRowUpdate={processRowUpdate}
        {...(selectable && { checkboxSelection: true })}
        disableRowSelectionOnClick={editable}
        loading={loading}
        pagination={pagination}
        pageSizeOptions={pageSizeOptions}
        initialState={{
          pagination: {
            paginationModel: { page: 0, pageSize },
          },
        }}
        slots={{
          toolbar: showToolbar ? CustomToolbar : undefined,
        }}
        sx={customizations.dataGrid}
      />
    </Box>
  );
};

DataTable.defaultProps = defaultProps;

export default DataTable; 