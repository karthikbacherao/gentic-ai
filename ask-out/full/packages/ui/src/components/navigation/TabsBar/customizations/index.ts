import { Theme } from '@mui/material/styles';

export interface TabsBarCustomization {
  container: any;
  titleText: any;
  tabs: any;
  tab: any;
  appBar: any;
  toolbar: any;
  title: any;
  buttonsContainer: any;
  button: any;
}

export interface TabsBarCustomizationsType {
  common: TabsBarCustomization;
  standard: TabsBarCustomization;
  compact: TabsBarCustomization;
  elevated: TabsBarCustomization;
  minimal: TabsBarCustomization;
  header: TabsBarCustomization;
  classic: TabsBarCustomization;
  modern: TabsBarCustomization;
  bootstrap: TabsBarCustomization;
  grayscale: TabsBarCustomization;
}

export const TabsBarCustomizations: TabsBarCustomizationsType = {
  common: {
    container: {
      width: '100%',
      padding: '1px',
      border: '1px solid #ccc',
      borderRadius: '8px',
      backgroundColor: '#f9f9f9',
    },
    titleText: {
      marginBottom: '16px',
      fontWeight: 'bold',
      color: '#333',
    },
    tabs: {},
    tab: {
      textTransform: 'none',
      padding: '8px 16px',
      marginRight: '8px',
      borderRadius: '16px',
      border: '2px solid #000',
      fontWeight: 'bold',
      minWidth: '100px',
      textAlign: 'center',
      transition: 'all 0.3s ease',
      backgroundColor: '#fff',
      color: '#000',
      '&:hover': {
        backgroundColor: '#f0f0f0',
      },
      '&.Mui-selected': {
        backgroundColor: '#d0e6fd',
        borderColor: '#1976d2',
        color: '#1976d2',
      },
    },
    appBar: {
      bgcolor: 'transparent',
    },
    toolbar: {},
    title: {
      flexGrow: 1,
      color: '#0a0a0a',
    },
    buttonsContainer: {},
    button: {
      marginLeft: 1,
      borderRadius: '20px',
      padding: '5px 15px',
      color: 'text.primary',
      border: '2px solid #c0c0c0',
      backgroundColor: 'transparent',
      textTransform: 'none',
      '&:hover': {
        backgroundColor: '#f4f4f4',
      },
    },
  },
  standard: {
    container: {
      width: '100%',
      padding: '8px',
      border: '1px solid #e0e0e0',
      borderRadius: '8px',
      backgroundColor: '#fafafa',
      boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
    },
    titleText: {
      marginBottom: '16px',
      fontWeight: 600,
      color: '#333',
      fontSize: '1.25rem',
    },
    tabs: {
      '& .MuiTabs-flexContainer': {
        gap: '8px',
      },
    },
    tab: {
      textTransform: 'none',
      padding: '12px 20px',
      borderRadius: '20px',
      border: '2px solid #1976d2',
      fontWeight: 600,
      minWidth: '120px',
      textAlign: 'center',
      transition: 'all 0.3s ease',
      backgroundColor: '#fff',
      color: '#1976d2',
      '&:hover': {
        backgroundColor: '#e3f2fd',
        transform: 'translateY(-1px)',
      },
      '&.Mui-selected': {
        backgroundColor: '#1976d2',
        borderColor: '#1976d2',
        color: '#fff',
        boxShadow: '0 2px 8px rgba(25, 118, 210, 0.3)',
      },
    },
    appBar: {
      bgcolor: 'transparent',
    },
    toolbar: {
      padding: '8px 16px',
    },
    title: {
      flexGrow: 1,
      color: '#333',
      fontWeight: 600,
    },
    buttonsContainer: {
      display: 'flex',
      gap: '8px',
    },
    button: {
      borderRadius: '20px',
      padding: '8px 16px',
      color: '#1976d2',
      border: '2px solid #1976d2',
      backgroundColor: 'transparent',
      textTransform: 'none',
      fontWeight: 600,
      '&:hover': {
        backgroundColor: '#e3f2fd',
        transform: 'translateY(-1px)',
      },
    },
  },
  compact: {
    container: {
      width: '100%',
      padding: '4px',
      border: '1px solid #e0e0e0',
      borderRadius: '6px',
      backgroundColor: '#fafafa',
    },
    titleText: {
      marginBottom: '12px',
      fontWeight: 600,
      color: '#333',
      fontSize: '1rem',
    },
    tabs: {
      '& .MuiTabs-flexContainer': {
        gap: '4px',
      },
    },
    tab: {
      textTransform: 'none',
      padding: '8px 12px',
      borderRadius: '16px',
      border: '1px solid #1976d2',
      fontWeight: 500,
      minWidth: '80px',
      textAlign: 'center',
      transition: 'all 0.2s ease',
      backgroundColor: '#fff',
      color: '#1976d2',
      fontSize: '0.875rem',
      '&:hover': {
        backgroundColor: '#e3f2fd',
      },
      '&.Mui-selected': {
        backgroundColor: '#1976d2',
        borderColor: '#1976d2',
        color: '#fff',
      },
    },
    appBar: {
      bgcolor: 'transparent',
    },
    toolbar: {
      padding: '4px 12px',
    },
    title: {
      flexGrow: 1,
      color: '#333',
      fontWeight: 600,
      fontSize: '1.5rem',
    },
    buttonsContainer: {
      display: 'flex',
      gap: '4px',
    },
    button: {
      borderRadius: '16px',
      padding: '6px 12px',
      color: '#1976d2',
      border: '1px solid #1976d2',
      backgroundColor: 'transparent',
      textTransform: 'none',
      fontWeight: 500,
      fontSize: '0.875rem',
      '&:hover': {
        backgroundColor: '#e3f2fd',
      },
    },
  },
  elevated: {
    container: {
      width: '100%',
      padding: '12px',
      border: '2px solid #1976d2',
      borderRadius: '12px',
      backgroundColor: '#fff',
      boxShadow: '0 4px 16px rgba(25, 118, 210, 0.15)',
    },
    titleText: {
      marginBottom: '20px',
      fontWeight: 700,
      color: '#1976d2',
      fontSize: '1.5rem',
    },
    tabs: {
      '& .MuiTabs-flexContainer': {
        gap: '12px',
      },
    },
    tab: {
      textTransform: 'none',
      padding: '16px 24px',
      borderRadius: '24px',
      border: '3px solid #1976d2',
      fontWeight: 700,
      minWidth: '140px',
      textAlign: 'center',
      transition: 'all 0.3s ease',
      backgroundColor: '#fff',
      color: '#1976d2',
      fontSize: '1rem',
      '&:hover': {
        backgroundColor: '#e3f2fd',
        transform: 'translateY(-2px)',
        boxShadow: '0 4px 12px rgba(25, 118, 210, 0.2)',
      },
      '&.Mui-selected': {
        backgroundColor: '#1976d2',
        borderColor: '#1976d2',
        color: '#fff',
        boxShadow: '0 6px 20px rgba(25, 118, 210, 0.4)',
      },
    },
    appBar: {
      bgcolor: 'transparent',
    },
    toolbar: {
      padding: '12px 20px',
    },
    title: {
      flexGrow: 1,
      color: '#1976d2',
      fontWeight: 700,
      fontSize: '2rem',
    },
    buttonsContainer: {
      display: 'flex',
      gap: '12px',
    },
    button: {
      borderRadius: '24px',
      padding: '12px 20px',
      color: '#1976d2',
      border: '3px solid #1976d2',
      backgroundColor: 'transparent',
      textTransform: 'none',
      fontWeight: 700,
      fontSize: '1rem',
      '&:hover': {
        backgroundColor: '#e3f2fd',
        transform: 'translateY(-2px)',
        boxShadow: '0 4px 12px rgba(25, 118, 210, 0.2)',
      },
    },
  },
  minimal: {
    container: {
      width: '100%',
      padding: '2px',
      border: '1px solid #e0e0e0',
      borderRadius: '4px',
      backgroundColor: 'transparent',
    },
    titleText: {
      marginBottom: '8px',
      fontWeight: 500,
      color: '#666',
      fontSize: '0.875rem',
    },
    tabs: {
      '& .MuiTabs-flexContainer': {
        gap: '2px',
      },
    },
    tab: {
      textTransform: 'none',
      padding: '6px 10px',
      borderRadius: '12px',
      border: '1px solid #e0e0e0',
      fontWeight: 500,
      minWidth: '60px',
      textAlign: 'center',
      transition: 'all 0.2s ease',
      backgroundColor: 'transparent',
      color: '#666',
      fontSize: '0.75rem',
      '&:hover': {
        backgroundColor: '#f5f5f5',
      },
      '&.Mui-selected': {
        backgroundColor: '#e0e0e0',
        borderColor: '#999',
        color: '#333',
      },
    },
    appBar: {
      bgcolor: 'transparent',
    },
    toolbar: {
      padding: '2px 8px',
    },
    title: {
      flexGrow: 1,
      color: '#666',
      fontWeight: 500,
      fontSize: '1.25rem',
    },
    buttonsContainer: {
      display: 'flex',
      gap: '2px',
    },
    button: {
      borderRadius: '12px',
      padding: '4px 8px',
      color: '#666',
      border: '1px solid #e0e0e0',
      backgroundColor: 'transparent',
      textTransform: 'none',
      fontWeight: 500,
      fontSize: '0.75rem',
      '&:hover': {
        backgroundColor: '#f5f5f5',
      },
    },
  },
  header: {
    container: {},
    titleText: {},
    tabs: {},
    tab: {},
    appBar: {
      bgcolor: 'transparent',
      boxShadow: 'none',
    },
    toolbar: {
      padding: '8px 16px',
      minHeight: '56px',
    },
    title: {
      flexGrow: 1,
      color: '#333',
      fontWeight: 600,
      fontSize: '1.75rem',
    },
    buttonsContainer: {
      display: 'flex',
      gap: '8px',
    },
    button: {
      borderRadius: '20px',
      padding: '8px 16px',
      color: '#1976d2',
      border: '2px solid #1976d2',
      backgroundColor: 'transparent',
      textTransform: 'none',
      fontWeight: 600,
      '&:hover': {
        backgroundColor: '#e3f2fd',
        transform: 'translateY(-1px)',
      },
    },
  },
  classic: {
    container: {
      width: '100%',
      padding: '8px',
      border: '2px solid #1976d2',
      borderRadius: '4px',
      backgroundColor: '#e3f2fd',
    },
    titleText: {
      marginBottom: '16px',
      fontWeight: 600,
      color: '#1976d2',
      fontSize: '1.25rem',
    },
    tabs: {
      '& .MuiTabs-flexContainer': {
        gap: '8px',
      },
    },
    tab: {
      textTransform: 'none',
      padding: '10px 16px',
      borderRadius: '4px',
      border: '2px solid #1976d2',
      fontWeight: 600,
      minWidth: '100px',
      textAlign: 'center',
      transition: 'all 0.3s ease',
      backgroundColor: '#fff',
      color: '#1976d2',
      '&:hover': {
        backgroundColor: '#bbdefb',
      },
      '&.Mui-selected': {
        backgroundColor: '#1976d2',
        borderColor: '#1976d2',
        color: '#fff',
      },
    },
    appBar: {
      bgcolor: 'transparent',
    },
    toolbar: {
      padding: '8px 16px',
    },
    title: {
      flexGrow: 1,
      color: '#1976d2',
      fontWeight: 600,
    },
    buttonsContainer: {
      display: 'flex',
      gap: '8px',
    },
    button: {
      borderRadius: '4px',
      padding: '8px 16px',
      color: '#1976d2',
      border: '2px solid #1976d2',
      backgroundColor: 'transparent',
      textTransform: 'none',
      fontWeight: 600,
      '&:hover': {
        backgroundColor: '#e3f2fd',
      },
    },
  },
  modern: {
    container: {
      width: '100%',
      padding: '12px',
      border: '2px solid #000',
      borderRadius: '12px',
      backgroundColor: '#fff',
      boxShadow: '0 4px 16px rgba(0,0,0,0.15)',
    },
    titleText: {
      marginBottom: '20px',
      fontWeight: 800,
      color: '#000',
      fontSize: '1.5rem',
    },
    tabs: {
      '& .MuiTabs-flexContainer': {
        gap: '12px',
      },
    },
    tab: {
      textTransform: 'none',
      padding: '16px 24px',
      borderRadius: '24px',
      border: '2px solid #000',
      fontWeight: 800,
      minWidth: '140px',
      textAlign: 'center',
      transition: 'all 0.3s ease',
      backgroundColor: '#fff',
      color: '#000',
      fontSize: '1rem',
      '&:hover': {
        backgroundColor: '#f0f0f0',
        transform: 'translateY(-2px)',
        boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
      },
      '&.Mui-selected': {
        backgroundColor: '#000',
        borderColor: '#000',
        color: '#fff',
        boxShadow: '0 6px 20px rgba(0,0,0,0.4)',
      },
    },
    appBar: {
      bgcolor: 'transparent',
    },
    toolbar: {
      padding: '12px 20px',
    },
    title: {
      flexGrow: 1,
      color: '#000',
      fontWeight: 800,
      fontSize: '2rem',
    },
    buttonsContainer: {
      display: 'flex',
      gap: '12px',
    },
    button: {
      borderRadius: '24px',
      padding: '12px 20px',
      color: '#000',
      border: '2px solid #000',
      backgroundColor: 'transparent',
      textTransform: 'none',
      fontWeight: 800,
      fontSize: '1rem',
      '&:hover': {
        backgroundColor: '#f0f0f0',
        transform: 'translateY(-2px)',
        boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
      },
    },
  },
  bootstrap: {
    container: {
      width: '100%',
      padding: '8px',
      border: '2px solid #0d6efd',
      borderRadius: '0.375rem',
      backgroundColor: '#e7f3ff',
    },
    titleText: {
      marginBottom: '16px',
      fontWeight: 600,
      color: '#0d6efd',
      fontSize: '1.25rem',
    },
    tabs: {
      '& .MuiTabs-flexContainer': {
        gap: '8px',
      },
    },
    tab: {
      textTransform: 'none',
      padding: '10px 16px',
      borderRadius: '0.375rem',
      border: '2px solid #0d6efd',
      fontWeight: 600,
      minWidth: '100px',
      textAlign: 'center',
      transition: 'all 0.3s ease',
      backgroundColor: '#fff',
      color: '#0d6efd',
      '&:hover': {
        backgroundColor: '#cce7ff',
      },
      '&.Mui-selected': {
        backgroundColor: '#0d6efd',
        borderColor: '#0d6efd',
        color: '#fff',
      },
    },
    appBar: {
      bgcolor: 'transparent',
    },
    toolbar: {
      padding: '8px 16px',
    },
    title: {
      flexGrow: 1,
      color: '#0d6efd',
      fontWeight: 600,
    },
    buttonsContainer: {
      display: 'flex',
      gap: '8px',
    },
    button: {
      borderRadius: '0.375rem',
      padding: '8px 16px',
      color: '#0d6efd',
      border: '2px solid #0d6efd',
      backgroundColor: 'transparent',
      textTransform: 'none',
      fontWeight: 600,
      '&:hover': {
        backgroundColor: '#e7f3ff',
      },
    },
  },
  grayscale: {
    container: {
      width: '100%',
      padding: '8px',
      border: '2px solid #424242',
      borderRadius: '4px',
      backgroundColor: '#f5f5f5',
    },
    titleText: {
      marginBottom: '16px',
      fontWeight: 600,
      color: '#424242',
      fontSize: '1.25rem',
    },
    tabs: {
      '& .MuiTabs-flexContainer': {
        gap: '8px',
      },
    },
    tab: {
      textTransform: 'none',
      padding: '10px 16px',
      borderRadius: '4px',
      border: '2px solid #424242',
      fontWeight: 600,
      minWidth: '100px',
      textAlign: 'center',
      transition: 'all 0.3s ease',
      backgroundColor: '#fff',
      color: '#424242',
      '&:hover': {
        backgroundColor: '#e0e0e0',
      },
      '&.Mui-selected': {
        backgroundColor: '#424242',
        borderColor: '#424242',
        color: '#fff',
      },
    },
    appBar: {
      bgcolor: 'transparent',
    },
    toolbar: {
      padding: '8px 16px',
    },
    title: {
      flexGrow: 1,
      color: '#424242',
      fontWeight: 600,
    },
    buttonsContainer: {
      display: 'flex',
      gap: '8px',
    },
    button: {
      borderRadius: '4px',
      padding: '8px 16px',
      color: '#424242',
      border: '2px solid #424242',
      backgroundColor: 'transparent',
      textTransform: 'none',
      fontWeight: 600,
      '&:hover': {
        backgroundColor: '#f5f5f5',
      },
    },
  },
}; 