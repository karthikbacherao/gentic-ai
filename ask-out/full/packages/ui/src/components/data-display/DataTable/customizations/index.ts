import { Theme } from '@mui/material/styles';

export interface DataTableCustomization {
  dataGrid: any;
  toolbar: any;
  addButton: any;
}

export interface DataTableCustomizationsType {
  common: DataTableCustomization;
  standard: DataTableCustomization;
  compact: DataTableCustomization;
  dense: DataTableCustomization;
  elevated: DataTableCustomization;
  classic: DataTableCustomization;
  modern: DataTableCustomization;
  bootstrap: DataTableCustomization;
  grayscale: DataTableCustomization;
}

export const DataTableCustomizations: DataTableCustomizationsType = {
  common: {
    dataGrid: {},
    toolbar: {
      p: 1,
      background: '#f5f5f5',
    },
    addButton: {
      borderRadius: '15px',
    },
  },
  standard: {
    dataGrid: {
      border: '1px solid #e0e0e0',
      borderRadius: '4px',
    },
    toolbar: {
      p: 1,
      background: '#f5f5f5',
      borderBottom: '1px solid #e0e0e0',
    },
    addButton: {
      borderRadius: '15px',
    },
  },
  compact: {
    dataGrid: {
      border: '1px solid #e0e0e0',
      borderRadius: '4px',
      '& .MuiDataGrid-cell': {
        padding: '4px 8px',
      },
    },
    toolbar: {
      p: 0.5,
      background: '#f5f5f5',
      borderBottom: '1px solid #e0e0e0',
    },
    addButton: {
      borderRadius: '12px',
      fontSize: '0.875rem',
    },
  },
  dense: {
    dataGrid: {
      border: '1px solid #e0e0e0',
      borderRadius: '4px',
      '& .MuiDataGrid-cell': {
        padding: '2px 4px',
      },
      '& .MuiDataGrid-columnHeader': {
        padding: '4px 8px',
      },
    },
    toolbar: {
      p: 0.5,
      background: '#f5f5f5',
      borderBottom: '1px solid #e0e0e0',
    },
    addButton: {
      borderRadius: '8px',
      fontSize: '0.75rem',
    },
  },
  elevated: {
    dataGrid: {
      border: '1px solid #e0e0e0',
      borderRadius: '8px',
      boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
    },
    toolbar: {
      p: 1,
      background: '#f5f5f5',
      borderBottom: '1px solid #e0e0e0',
      borderTopLeftRadius: '8px',
      borderTopRightRadius: '8px',
    },
    addButton: {
      borderRadius: '20px',
      boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
    },
  },
  classic: {
    dataGrid: {
      border: '1px solid #1976d2',
      borderRadius: '4px',
      '& .MuiDataGrid-columnHeader': {
        backgroundColor: '#1976d2',
        color: '#ffffff',
      },
    },
    toolbar: {
      p: 1,
      background: '#e3f2fd',
      borderBottom: '1px solid #1976d2',
    },
    addButton: {
      borderRadius: '15px',
      backgroundColor: '#1976d2',
    },
  },
  modern: {
    dataGrid: {
      border: '1px solid #000000',
      borderRadius: '8px',
      '& .MuiDataGrid-columnHeader': {
        backgroundColor: '#000000',
        color: '#ffffff',
      },
    },
    toolbar: {
      p: 1,
      background: '#f5f5f5',
      borderBottom: '1px solid #000000',
      borderTopLeftRadius: '8px',
      borderTopRightRadius: '8px',
    },
    addButton: {
      borderRadius: '20px',
      backgroundColor: '#000000',
    },
  },
  bootstrap: {
    dataGrid: {
      border: '1px solid #0d6efd',
      borderRadius: '0.25rem',
      '& .MuiDataGrid-columnHeader': {
        backgroundColor: '#0d6efd',
        color: '#ffffff',
      },
    },
    toolbar: {
      p: 1,
      background: '#e7f3ff',
      borderBottom: '1px solid #0d6efd',
    },
    addButton: {
      borderRadius: '0.25rem',
      backgroundColor: '#0d6efd',
    },
  },
  grayscale: {
    dataGrid: {
      border: '1px solid #424242',
      borderRadius: '4px',
      '& .MuiDataGrid-columnHeader': {
        backgroundColor: '#424242',
        color: '#ffffff',
      },
    },
    toolbar: {
      p: 1,
      background: '#f5f5f5',
      borderBottom: '1px solid #424242',
    },
    addButton: {
      borderRadius: '15px',
      backgroundColor: '#424242',
    },
  },
}; 