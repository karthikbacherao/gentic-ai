import { Theme } from '@mui/material/styles';

export interface PolicyCustomization {
  container: any;
  background: any;
  title: any;
  content: any;
}

export interface PolicyCustomizationsType {
  common: PolicyCustomization;
  standard: PolicyCustomization;
  compact: PolicyCustomization;
  elevated: PolicyCustomization;
  minimal: PolicyCustomization;
  classic: PolicyCustomization;
  modern: PolicyCustomization;
  bootstrap: PolicyCustomization;
  grayscale: PolicyCustomization;
}

export const PolicyCustomizations: PolicyCustomizationsType = {
  common: {
    container: {
      p: 4,
      mt: 8,
    },
    background: {
      bgcolor: '#ddd',
    },
    title: {
      fontSize: '32px',
      mb: 3,
    },
    content: {},
  },
  standard: {
    container: {
      p: 6,
      mt: 8,
      borderRadius: 8,
    },
    background: {
      bgcolor: '#f5f7fa',
      boxShadow: '0 4px 16px rgba(0,0,0,0.1)',
    },
    title: {
      fontSize: '2.5rem',
      mb: 4,
      fontWeight: 700,
      color: '#333',
      textAlign: 'center',
    },
    content: {
      fontSize: '1.1rem',
      lineHeight: 1.8,
      color: '#555',
    },
  },
  compact: {
    container: {
      p: 4,
      mt: 6,
      borderRadius: 6,
    },
    background: {
      bgcolor: '#f8f9fa',
      boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
    },
    title: {
      fontSize: '2rem',
      mb: 3,
      fontWeight: 600,
      color: '#333',
      textAlign: 'center',
    },
    content: {
      fontSize: '1rem',
      lineHeight: 1.6,
      color: '#555',
    },
  },
  elevated: {
    container: {
      p: 8,
      mt: 10,
      borderRadius: 12,
    },
    background: {
      bgcolor: '#fff',
      boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
      border: '1px solid #e0e0e0',
    },
    title: {
      fontSize: '3rem',
      mb: 6,
      fontWeight: 800,
      color: '#1976d2',
      textAlign: 'center',
      textShadow: '0 2px 4px rgba(0,0,0,0.1)',
    },
    content: {
      fontSize: '1.2rem',
      lineHeight: 2,
      color: '#333',
      textAlign: 'justify',
    },
  },
  minimal: {
    container: {
      p: 3,
      mt: 4,
      borderRadius: 4,
    },
    background: {
      bgcolor: '#fafafa',
      border: '1px solid #e0e0e0',
    },
    title: {
      fontSize: '1.5rem',
      mb: 2,
      fontWeight: 500,
      color: '#666',
      textAlign: 'left',
    },
    content: {
      fontSize: '0.875rem',
      lineHeight: 1.5,
      color: '#666',
    },
  },
  classic: {
    container: {
      p: 6,
      mt: 8,
      borderRadius: 4,
    },
    background: {
      bgcolor: '#e3f2fd',
      boxShadow: '0 2px 8px rgba(25, 118, 210, 0.1)',
      border: '2px solid #bbdefb',
    },
    title: {
      fontSize: '2.5rem',
      mb: 4,
      fontWeight: 600,
      color: '#1976d2',
      textAlign: 'center',
    },
    content: {
      fontSize: '1.1rem',
      lineHeight: 1.8,
      color: '#1976d2',
    },
  },
  modern: {
    container: {
      p: 8,
      mt: 10,
      borderRadius: 12,
    },
    background: {
      bgcolor: '#fff',
      boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
    },
    title: {
      fontSize: '3rem',
      mb: 6,
      fontWeight: 800,
      color: '#000',
      textAlign: 'center',
    },
    content: {
      fontSize: '1.2rem',
      lineHeight: 2,
      color: '#000',
      textAlign: 'justify',
    },
  },
  bootstrap: {
    container: {
      p: 6,
      mt: 8,
      borderRadius: '0.375rem',
    },
    background: {
      bgcolor: '#e7f3ff',
      boxShadow: '0 2px 8px rgba(13, 110, 253, 0.1)',
      border: '2px solid #cce7ff',
    },
    title: {
      fontSize: '2.5rem',
      mb: 4,
      fontWeight: 600,
      color: '#0d6efd',
      textAlign: 'center',
    },
    content: {
      fontSize: '1.1rem',
      lineHeight: 1.8,
      color: '#0d6efd',
    },
  },
  grayscale: {
    container: {
      p: 6,
      mt: 8,
      borderRadius: 4,
    },
    background: {
      bgcolor: '#f5f5f5',
      boxShadow: '0 2px 8px rgba(66, 66, 66, 0.1)',
      border: '2px solid #e0e0e0',
    },
    title: {
      fontSize: '2.5rem',
      mb: 4,
      fontWeight: 600,
      color: '#424242',
      textAlign: 'center',
    },
    content: {
      fontSize: '1.1rem',
      lineHeight: 1.8,
      color: '#424242',
    },
  },
}; 