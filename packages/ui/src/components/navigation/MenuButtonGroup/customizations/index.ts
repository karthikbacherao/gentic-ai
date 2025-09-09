import { Theme } from '@mui/material/styles';

export interface MenuButtonGroupCustomization {
  container: any;
  scrollContainer: any;
  buttonGroup: any;
  button: any;
  activeButton: any;
}

export interface MenuButtonGroupCustomizationsType {
  common: MenuButtonGroupCustomization;
  standard: MenuButtonGroupCustomization;
  compact: MenuButtonGroupCustomization;
  elevated: MenuButtonGroupCustomization;
  minimal: MenuButtonGroupCustomization;
  classic: MenuButtonGroupCustomization;
  modern: MenuButtonGroupCustomization;
  bootstrap: MenuButtonGroupCustomization;
  grayscale: MenuButtonGroupCustomization;
}

export const MenuButtonGroupCustomizations: MenuButtonGroupCustomizationsType = {
  common: {
    container: {
      bgcolor: '#fff',
      mb: 1,
      marginTop: '5px',
    },
    scrollContainer: {
      display: 'flex',
      overflowX: 'auto',
      whiteSpace: 'nowrap',
      padding: '10px',
    },
    buttonGroup: {},
    button: {
      marginRight: '5px',
    },
    activeButton: {},
  },
  standard: {
    container: {
      bgcolor: '#fff',
      mb: 2,
      marginTop: '8px',
      borderRadius: 8,
      boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
    },
    scrollContainer: {
      display: 'flex',
      overflowX: 'auto',
      whiteSpace: 'nowrap',
      padding: '12px',
    },
    buttonGroup: {
      borderRadius: 6,
    },
    button: {
      marginRight: '8px',
      borderRadius: 6,
      fontWeight: 600,
      textTransform: 'none',
      transition: 'all 0.2s ease',
      '&:hover': {
        transform: 'translateY(-1px)',
      },
    },
    activeButton: {
      boxShadow: '0 2px 8px rgba(25, 118, 210, 0.3)',
    },
  },
  compact: {
    container: {
      bgcolor: '#fff',
      mb: 1,
      marginTop: '4px',
      borderRadius: 4,
      boxShadow: '0 1px 4px rgba(0,0,0,0.1)',
    },
    scrollContainer: {
      display: 'flex',
      overflowX: 'auto',
      whiteSpace: 'nowrap',
      padding: '8px',
    },
    buttonGroup: {
      borderRadius: 4,
    },
    button: {
      marginRight: '4px',
      borderRadius: 4,
      fontWeight: 600,
      textTransform: 'none',
      fontSize: '0.875rem',
      padding: '6px 12px',
      transition: 'all 0.2s ease',
    },
    activeButton: {
      boxShadow: '0 1px 4px rgba(25, 118, 210, 0.3)',
    },
  },
  elevated: {
    container: {
      bgcolor: '#fff',
      mb: 3,
      marginTop: '12px',
      borderRadius: 12,
      boxShadow: '0 4px 16px rgba(0,0,0,0.15)',
    },
    scrollContainer: {
      display: 'flex',
      overflowX: 'auto',
      whiteSpace: 'nowrap',
      padding: '16px',
    },
    buttonGroup: {
      borderRadius: 8,
    },
    button: {
      marginRight: '12px',
      borderRadius: 8,
      fontWeight: 700,
      textTransform: 'none',
      fontSize: '1rem',
      padding: '10px 20px',
      transition: 'all 0.3s ease',
      '&:hover': {
        transform: 'translateY(-2px)',
        boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
      },
    },
    activeButton: {
      boxShadow: '0 4px 12px rgba(25, 118, 210, 0.4)',
    },
  },
  minimal: {
    container: {
      bgcolor: '#f9f9f9',
      mb: 1,
      marginTop: '2px',
      border: '1px solid #e0e0e0',
    },
    scrollContainer: {
      display: 'flex',
      overflowX: 'auto',
      whiteSpace: 'nowrap',
      padding: '6px',
    },
    buttonGroup: {
      borderRadius: 2,
    },
    button: {
      marginRight: '2px',
      borderRadius: 2,
      fontWeight: 400,
      textTransform: 'none',
      fontSize: '0.75rem',
      padding: '4px 8px',
      backgroundColor: '#f9f9f9',
      '&:hover': {
        backgroundColor: '#f0f0f0',
      },
    },
    activeButton: {
      backgroundColor: '#e3f2fd',
      borderColor: '#1976d2',
    },
  },
  classic: {
    container: {
      bgcolor: '#fff',
      mb: 2,
      marginTop: '8px',
      borderRadius: 4,
      boxShadow: '0 2px 8px rgba(25, 118, 210, 0.1)',
      border: '1px solid #bbdefb',
    },
    scrollContainer: {
      display: 'flex',
      overflowX: 'auto',
      whiteSpace: 'nowrap',
      padding: '12px',
    },
    buttonGroup: {
      borderRadius: 4,
    },
    button: {
      marginRight: '8px',
      borderRadius: 4,
      fontWeight: 600,
      textTransform: 'none',
      borderColor: '#1976d2',
      color: '#1976d2',
      '&:hover': {
        backgroundColor: '#e3f2fd',
      },
    },
    activeButton: {
      backgroundColor: '#1976d2',
      color: '#fff',
      '&:hover': {
        backgroundColor: '#1565c0',
      },
    },
  },
  modern: {
    container: {
      bgcolor: '#fff',
      mb: 3,
      marginTop: '12px',
      borderRadius: 12,
      boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
    },
    scrollContainer: {
      display: 'flex',
      overflowX: 'auto',
      whiteSpace: 'nowrap',
      padding: '16px',
    },
    buttonGroup: {
      borderRadius: 8,
    },
    button: {
      marginRight: '12px',
      borderRadius: 8,
      fontWeight: 800,
      textTransform: 'none',
      fontSize: '1rem',
      padding: '12px 24px',
      borderColor: '#000',
      color: '#000',
      transition: 'all 0.3s ease',
      '&:hover': {
        backgroundColor: '#f0f0f0',
        transform: 'translateY(-2px)',
        boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
      },
    },
    activeButton: {
      backgroundColor: '#000',
      color: '#fff',
      '&:hover': {
        backgroundColor: '#333',
      },
    },
  },
  bootstrap: {
    container: {
      bgcolor: '#fff',
      mb: 2,
      marginTop: '8px',
      borderRadius: '0.375rem',
      boxShadow: '0 2px 8px rgba(13, 110, 253, 0.1)',
      border: '1px solid #cce7ff',
    },
    scrollContainer: {
      display: 'flex',
      overflowX: 'auto',
      whiteSpace: 'nowrap',
      padding: '12px',
    },
    buttonGroup: {
      borderRadius: '0.375rem',
    },
    button: {
      marginRight: '8px',
      borderRadius: '0.375rem',
      fontWeight: 600,
      textTransform: 'none',
      borderColor: '#0d6efd',
      color: '#0d6efd',
      '&:hover': {
        backgroundColor: '#e7f3ff',
      },
    },
    activeButton: {
      backgroundColor: '#0d6efd',
      color: '#fff',
      '&:hover': {
        backgroundColor: '#0b5ed7',
      },
    },
  },
  grayscale: {
    container: {
      bgcolor: '#fff',
      mb: 2,
      marginTop: '8px',
      borderRadius: 4,
      boxShadow: '0 2px 8px rgba(66, 66, 66, 0.1)',
      border: '1px solid #e0e0e0',
    },
    scrollContainer: {
      display: 'flex',
      overflowX: 'auto',
      whiteSpace: 'nowrap',
      padding: '12px',
    },
    buttonGroup: {
      borderRadius: 4,
    },
    button: {
      marginRight: '8px',
      borderRadius: 4,
      fontWeight: 600,
      textTransform: 'none',
      borderColor: '#424242',
      color: '#424242',
      '&:hover': {
        backgroundColor: '#f5f5f5',
      },
    },
    activeButton: {
      backgroundColor: '#424242',
      color: '#fff',
      '&:hover': {
        backgroundColor: '#616161',
      },
    },
  },
}; 