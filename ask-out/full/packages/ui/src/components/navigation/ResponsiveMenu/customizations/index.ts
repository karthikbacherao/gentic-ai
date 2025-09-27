import { Theme } from '@mui/material/styles';

export interface ResponsiveMenuCustomization {
  drawer: any;
  sectionTitle: any;
  listItem: any;
  listItemIcon: any;
  listItemText: any;
  itemText: any;
  activeItem: {
    background: string;
  };
  divider: any;
}

export interface ResponsiveMenuCustomizationsType {
  common: ResponsiveMenuCustomization;
  standard: ResponsiveMenuCustomization;
  compact: ResponsiveMenuCustomization;
  elevated: ResponsiveMenuCustomization;
  minimal: ResponsiveMenuCustomization;
  classic: ResponsiveMenuCustomization;
  modern: ResponsiveMenuCustomization;
  bootstrap: ResponsiveMenuCustomization;
  grayscale: ResponsiveMenuCustomization;
}

export const ResponsiveMenuCustomizations: ResponsiveMenuCustomizationsType = {
  common: {
    drawer: {
      backgroundColor: '#fff',
    },
    sectionTitle: {
      color: '#aaa',
      m: 1,
      ml: '16px',
      mb: 0,
      fontWeight: 'bold',
    },
    listItem: {
      ml: '10px',
      hoverBackground: '#eee',
    },
    listItemIcon: {
      minWidth: 32,
    },
    listItemText: {
      color: '#6b6771',
    },
    itemText: {},
    activeItem: {
      background: '#eee',
    },
    divider: {
      fontWeight: 'bolder',
      borderBottomWidth: '2px',
    },
  },
  standard: {
    drawer: {
      backgroundColor: '#fff',
      borderRight: '1px solid #e0e0e0',
    },
    sectionTitle: {
      color: '#666',
      m: 1,
      ml: '16px',
      mb: 0,
      fontWeight: 'bold',
      fontSize: '0.875rem',
    },
    listItem: {
      ml: '10px',
      borderRadius: '4px',
      margin: '2px 8px',
      hoverBackground: '#f5f5f5',
    },
    listItemIcon: {
      minWidth: 32,
      color: '#666',
    },
    listItemText: {
      color: '#333',
    },
    itemText: {},
    activeItem: {
      background: '#e3f2fd',
    },
    divider: {
      margin: '8px 16px',
      borderBottomWidth: '1px',
    },
  },
  compact: {
    drawer: {
      backgroundColor: '#fff',
      borderRight: '1px solid #e0e0e0',
    },
    sectionTitle: {
      color: '#666',
      m: 0.5,
      ml: '12px',
      mb: 0,
      fontWeight: 'bold',
      fontSize: '0.75rem',
    },
    listItem: {
      ml: '8px',
      borderRadius: '4px',
      margin: '1px 6px',
      hoverBackground: '#f5f5f5',
    },
    listItemIcon: {
      minWidth: 24,
      color: '#666',
    },
    listItemText: {
      color: '#333',
    },
    itemText: {
      fontSize: '0.875rem',
    },
    activeItem: {
      background: '#e3f2fd',
    },
    divider: {
      margin: '4px 12px',
      borderBottomWidth: '1px',
    },
  },
  elevated: {
    drawer: {
      backgroundColor: '#fff',
      borderRight: '1px solid #e0e0e0',
      boxShadow: '2px 0 8px rgba(0,0,0,0.1)',
    },
    sectionTitle: {
      color: '#333',
      m: 1.5,
      ml: '20px',
      mb: 0,
      fontWeight: 'bold',
      fontSize: '1rem',
    },
    listItem: {
      ml: '12px',
      borderRadius: '8px',
      margin: '4px 10px',
      hoverBackground: '#f8f9fa',
    },
    listItemIcon: {
      minWidth: 36,
      color: '#333',
    },
    listItemText: {
      color: '#333',
    },
    itemText: {},
    activeItem: {
      background: '#e3f2fd',
    },
    divider: {
      margin: '12px 20px',
      borderBottomWidth: '2px',
    },
  },
  minimal: {
    drawer: {
      backgroundColor: 'transparent',
      borderRight: 'none',
    },
    sectionTitle: {
      color: '#999',
      m: 0.5,
      ml: '8px',
      mb: 0,
      fontWeight: 'normal',
      fontSize: '0.75rem',
    },
    listItem: {
      ml: '4px',
      borderRadius: '0',
      margin: '0',
      hoverBackground: 'rgba(0,0,0,0.05)',
    },
    listItemIcon: {
      minWidth: 24,
      color: '#999',
    },
    listItemText: {
      color: '#666',
    },
    itemText: {
      fontSize: '0.875rem',
    },
    activeItem: {
      background: 'rgba(0,0,0,0.1)',
    },
    divider: {
      margin: '2px 8px',
      borderBottomWidth: '1px',
      opacity: 0.3,
    },
  },
  classic: {
    drawer: {
      backgroundColor: '#fff',
      borderRight: '1px solid #1976d2',
    },
    sectionTitle: {
      color: '#1976d2',
      m: 1,
      ml: '16px',
      mb: 0,
      fontWeight: 'bold',
      fontSize: '0.875rem',
    },
    listItem: {
      ml: '10px',
      borderRadius: '4px',
      margin: '2px 8px',
      hoverBackground: '#e3f2fd',
    },
    listItemIcon: {
      minWidth: 32,
      color: '#1976d2',
    },
    listItemText: {
      color: '#1976d2',
    },
    itemText: {},
    activeItem: {
      background: '#e3f2fd',
    },
    divider: {
      margin: '8px 16px',
      borderBottomWidth: '1px',
      borderColor: '#1976d2',
    },
  },
  modern: {
    drawer: {
      backgroundColor: '#fff',
      borderRight: '1px solid #000',
    },
    sectionTitle: {
      color: '#000',
      m: 1.5,
      ml: '20px',
      mb: 0,
      fontWeight: 'bold',
      fontSize: '1rem',
    },
    listItem: {
      ml: '12px',
      borderRadius: '8px',
      margin: '4px 10px',
      hoverBackground: '#f5f5f5',
    },
    listItemIcon: {
      minWidth: 36,
      color: '#000',
    },
    listItemText: {
      color: '#000',
    },
    itemText: {},
    activeItem: {
      background: '#f5f5f5',
    },
    divider: {
      margin: '12px 20px',
      borderBottomWidth: '2px',
      borderColor: '#000',
    },
  },
  bootstrap: {
    drawer: {
      backgroundColor: '#fff',
      borderRight: '1px solid #0d6efd',
    },
    sectionTitle: {
      color: '#0d6efd',
      m: 1,
      ml: '16px',
      mb: 0,
      fontWeight: 'bold',
      fontSize: '0.875rem',
    },
    listItem: {
      ml: '10px',
      borderRadius: '0.25rem',
      margin: '2px 8px',
      hoverBackground: '#e7f3ff',
    },
    listItemIcon: {
      minWidth: 32,
      color: '#0d6efd',
    },
    listItemText: {
      color: '#0d6efd',
    },
    itemText: {},
    activeItem: {
      background: '#e7f3ff',
    },
    divider: {
      margin: '8px 16px',
      borderBottomWidth: '1px',
      borderColor: '#0d6efd',
    },
  },
  grayscale: {
    drawer: {
      backgroundColor: '#fff',
      borderRight: '1px solid #424242',
    },
    sectionTitle: {
      color: '#424242',
      m: 1,
      ml: '16px',
      mb: 0,
      fontWeight: 'bold',
      fontSize: '0.875rem',
    },
    listItem: {
      ml: '10px',
      borderRadius: '4px',
      margin: '2px 8px',
      hoverBackground: '#f5f5f5',
    },
    listItemIcon: {
      minWidth: 32,
      color: '#424242',
    },
    listItemText: {
      color: '#424242',
    },
    itemText: {},
    activeItem: {
      background: '#f5f5f5',
    },
    divider: {
      margin: '8px 16px',
      borderBottomWidth: '1px',
      borderColor: '#424242',
    },
  },
}; 