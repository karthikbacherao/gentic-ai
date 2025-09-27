import { Theme } from '@mui/material/styles';

export interface ToolbarCustomization {
  toolbarContainer: any;
  buttonGroup: any;
  button: any;
  buttonIcon: any;
  menu: any;
  subMenu: any;
  subMenuItem: any;
}

export interface ToolbarCustomizationsType {
  common: ToolbarCustomization;
  standard: ToolbarCustomization;
  compact: ToolbarCustomization;
  elevated: ToolbarCustomization;
  minimal: ToolbarCustomization;
  classic: ToolbarCustomization;
  modern: ToolbarCustomization;
  bootstrap: ToolbarCustomization;
  grayscale: ToolbarCustomization;
}

export const ToolbarCustomizations: ToolbarCustomizationsType = {
  common: {
    toolbarContainer: {},
    buttonGroup: {
      border: '2px solid #1976d2',
    },
    button: {},
    buttonIcon: {
      bgcolor: '#1976d2',
      border: '2px solid #1976d2',
      color: '#ffffff',
    },
    menu: {},
    subMenu: {},
    subMenuItem: {},
  },
  standard: {
    toolbarContainer: {
      borderRadius: '8px',
      boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
    },
    buttonGroup: {
      border: '2px solid #1976d2',
      borderRadius: '8px',
      overflow: 'hidden',
    },
    button: {
      borderRadius: '0',
      '&:hover': {
        backgroundColor: '#1565c0',
      },
    },
    buttonIcon: {
      bgcolor: '#1976d2',
      border: '2px solid #1976d2',
      color: '#ffffff',
      borderRadius: '4px',
      padding: '4px',
    },
    menu: {
      '& .MuiPaper-root': {
        borderRadius: '8px',
        boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
      },
    },
    subMenu: {
      '& .MuiPaper-root': {
        borderRadius: '8px',
        boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
      },
    },
    subMenuItem: {
      borderRadius: '4px',
      margin: '2px 8px',
      '&:hover': {
        backgroundColor: '#f5f5f5',
      },
    },
  },
  compact: {
    toolbarContainer: {
      borderRadius: '6px',
      boxShadow: '0 1px 4px rgba(0,0,0,0.1)',
    },
    buttonGroup: {
      border: '1px solid #1976d2',
      borderRadius: '6px',
      overflow: 'hidden',
    },
    button: {
      borderRadius: '0',
      fontSize: '0.875rem',
      '&:hover': {
        backgroundColor: '#1565c0',
      },
    },
    buttonIcon: {
      bgcolor: '#1976d2',
      border: '1px solid #1976d2',
      color: '#ffffff',
      borderRadius: '3px',
      padding: '3px',
      fontSize: '1rem',
    },
    menu: {
      '& .MuiPaper-root': {
        borderRadius: '6px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
      },
    },
    subMenu: {
      '& .MuiPaper-root': {
        borderRadius: '6px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
      },
    },
    subMenuItem: {
      borderRadius: '3px',
      margin: '1px 6px',
      fontSize: '0.875rem',
      '&:hover': {
        backgroundColor: '#f5f5f5',
      },
    },
  },
  elevated: {
    toolbarContainer: {
      borderRadius: '12px',
      boxShadow: '0 4px 16px rgba(0,0,0,0.15)',
    },
    buttonGroup: {
      border: '3px solid #1976d2',
      borderRadius: '12px',
      overflow: 'hidden',
    },
    button: {
      borderRadius: '0',
      fontSize: '1.125rem',
      fontWeight: 600,
      '&:hover': {
        backgroundColor: '#1565c0',
        transform: 'translateY(-1px)',
      },
    },
    buttonIcon: {
      bgcolor: '#1976d2',
      border: '3px solid #1976d2',
      color: '#ffffff',
      borderRadius: '8px',
      padding: '6px',
      fontSize: '1.25rem',
    },
    menu: {
      '& .MuiPaper-root': {
        borderRadius: '12px',
        boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
      },
    },
    subMenu: {
      '& .MuiPaper-root': {
        borderRadius: '12px',
        boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
      },
    },
    subMenuItem: {
      borderRadius: '8px',
      margin: '4px 12px',
      fontSize: '1rem',
      fontWeight: 500,
      '&:hover': {
        backgroundColor: '#f0f0f0',
        transform: 'translateX(2px)',
      },
    },
  },
  minimal: {
    toolbarContainer: {
      borderRadius: '4px',
      boxShadow: 'none',
      border: '1px solid #e0e0e0',
    },
    buttonGroup: {
      border: '1px solid #e0e0e0',
      borderRadius: '4px',
      overflow: 'hidden',
    },
    button: {
      borderRadius: '0',
      fontSize: '0.875rem',
      '&:hover': {
        backgroundColor: '#f5f5f5',
      },
    },
    buttonIcon: {
      bgcolor: 'transparent',
      border: '1px solid #e0e0e0',
      color: '#666',
      borderRadius: '2px',
      padding: '2px',
    },
    menu: {
      '& .MuiPaper-root': {
        borderRadius: '4px',
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
        border: '1px solid #e0e0e0',
      },
    },
    subMenu: {
      '& .MuiPaper-root': {
        borderRadius: '4px',
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
        border: '1px solid #e0e0e0',
      },
    },
    subMenuItem: {
      borderRadius: '2px',
      margin: '1px 4px',
      fontSize: '0.75rem',
      '&:hover': {
        backgroundColor: '#f9f9f9',
      },
    },
  },
  classic: {
    toolbarContainer: {
      borderRadius: '4px',
      boxShadow: '0 2px 4px rgba(25, 118, 210, 0.1)',
      border: '1px solid #1976d2',
    },
    buttonGroup: {
      border: '2px solid #1976d2',
      borderRadius: '4px',
      overflow: 'hidden',
    },
    button: {
      borderRadius: '0',
      '&:hover': {
        backgroundColor: '#1565c0',
      },
    },
    buttonIcon: {
      bgcolor: '#1976d2',
      border: '2px solid #1976d2',
      color: '#ffffff',
      borderRadius: '4px',
      padding: '4px',
    },
    menu: {
      '& .MuiPaper-root': {
        borderRadius: '4px',
        boxShadow: '0 2px 8px rgba(25, 118, 210, 0.15)',
        border: '1px solid #1976d2',
      },
    },
    subMenu: {
      '& .MuiPaper-root': {
        borderRadius: '4px',
        boxShadow: '0 2px 8px rgba(25, 118, 210, 0.15)',
        border: '1px solid #1976d2',
      },
    },
    subMenuItem: {
      borderRadius: '4px',
      margin: '2px 8px',
      color: '#1976d2',
      '&:hover': {
        backgroundColor: '#e3f2fd',
      },
    },
  },
  modern: {
    toolbarContainer: {
      borderRadius: '12px',
      boxShadow: '0 4px 16px rgba(0,0,0,0.15)',
    },
    buttonGroup: {
      border: '2px solid #000',
      borderRadius: '12px',
      overflow: 'hidden',
    },
    button: {
      borderRadius: '0',
      fontSize: '1rem',
      fontWeight: 600,
      '&:hover': {
        backgroundColor: '#000',
        color: '#fff',
      },
    },
    buttonIcon: {
      bgcolor: '#000',
      border: '2px solid #000',
      color: '#ffffff',
      borderRadius: '8px',
      padding: '4px',
    },
    menu: {
      '& .MuiPaper-root': {
        borderRadius: '12px',
        boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
      },
    },
    subMenu: {
      '& .MuiPaper-root': {
        borderRadius: '12px',
        boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
      },
    },
    subMenuItem: {
      borderRadius: '8px',
      margin: '4px 12px',
      color: '#000',
      fontWeight: 500,
      '&:hover': {
        backgroundColor: '#f0f0f0',
        transform: 'translateX(2px)',
      },
    },
  },
  bootstrap: {
    toolbarContainer: {
      borderRadius: '0.375rem',
      boxShadow: '0 2px 4px rgba(13, 110, 253, 0.1)',
      border: '1px solid #0d6efd',
    },
    buttonGroup: {
      border: '2px solid #0d6efd',
      borderRadius: '0.375rem',
      overflow: 'hidden',
    },
    button: {
      borderRadius: '0',
      '&:hover': {
        backgroundColor: '#0b5ed7',
      },
    },
    buttonIcon: {
      bgcolor: '#0d6efd',
      border: '2px solid #0d6efd',
      color: '#ffffff',
      borderRadius: '0.375rem',
      padding: '4px',
    },
    menu: {
      '& .MuiPaper-root': {
        borderRadius: '0.375rem',
        boxShadow: '0 2px 8px rgba(13, 110, 253, 0.15)',
        border: '1px solid #0d6efd',
      },
    },
    subMenu: {
      '& .MuiPaper-root': {
        borderRadius: '0.375rem',
        boxShadow: '0 2px 8px rgba(13, 110, 253, 0.15)',
        border: '1px solid #0d6efd',
      },
    },
    subMenuItem: {
      borderRadius: '0.375rem',
      margin: '2px 8px',
      color: '#0d6efd',
      '&:hover': {
        backgroundColor: '#e7f3ff',
      },
    },
  },
  grayscale: {
    toolbarContainer: {
      borderRadius: '4px',
      boxShadow: '0 2px 4px rgba(66, 66, 66, 0.1)',
      border: '1px solid #424242',
    },
    buttonGroup: {
      border: '2px solid #424242',
      borderRadius: '4px',
      overflow: 'hidden',
    },
    button: {
      borderRadius: '0',
      '&:hover': {
        backgroundColor: '#616161',
      },
    },
    buttonIcon: {
      bgcolor: '#424242',
      border: '2px solid #424242',
      color: '#ffffff',
      borderRadius: '4px',
      padding: '4px',
    },
    menu: {
      '& .MuiPaper-root': {
        borderRadius: '4px',
        boxShadow: '0 2px 8px rgba(66, 66, 66, 0.15)',
        border: '1px solid #424242',
      },
    },
    subMenu: {
      '& .MuiPaper-root': {
        borderRadius: '4px',
        boxShadow: '0 2px 8px rgba(66, 66, 66, 0.15)',
        border: '1px solid #424242',
      },
    },
    subMenuItem: {
      borderRadius: '4px',
      margin: '2px 8px',
      color: '#424242',
      '&:hover': {
        backgroundColor: '#f5f5f5',
      },
    },
  },
}; 