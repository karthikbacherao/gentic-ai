import { Theme } from '@mui/material/styles';

export interface ContactCustomization {
  title: any;
  description: any;
  card: any;
  iconContainer: any;
  methodTitle: any;
  methodDescription: any;
  contactInfo: any;
  actionButton: any;
  simpleContact: any;
  simpleContactItem: any;
}

export interface ContactCustomizationsType {
  common: ContactCustomization;
  standard: ContactCustomization;
  compact: ContactCustomization;
  elevated: ContactCustomization;
  minimal: ContactCustomization;
  classic: ContactCustomization;
  modern: ContactCustomization;
  bootstrap: ContactCustomization;
  grayscale: ContactCustomization;
}

export const ContactCustomizations: ContactCustomizationsType = {
  common: {
    title: {},
    description: {},
    card: {
      p: 2,
      borderRadius: 10,
      textAlign: 'center',
      bgcolor: '#f5f5f5',
      elevation: 0,
    },
    iconContainer: {},
    methodTitle: {
      color: '#333',
    },
    methodDescription: {},
    contactInfo: {},
    actionButton: {},
    simpleContact: {},
    simpleContactItem: {},
  },
  standard: {
    title: {
      fontSize: '2rem',
      fontWeight: 600,
      mb: 3,
    },
    description: {
      color: '#666',
      lineHeight: 1.6,
    },
    card: {
      p: 3,
      borderRadius: 12,
      textAlign: 'center',
      bgcolor: '#f8f9fa',
      elevation: 2,
      transition: 'transform 0.2s ease-in-out',
      '&:hover': {
        transform: 'translateY(-4px)',
      },
    },
    iconContainer: {
      mb: 2,
    },
    methodTitle: {
      color: '#333',
      fontWeight: 600,
      fontSize: '1.5rem',
    },
    methodDescription: {
      color: '#666',
      lineHeight: 1.5,
    },
    contactInfo: {
      mb: 2,
    },
    actionButton: {
      borderRadius: '25px',
      px: 3,
      py: 1,
      fontWeight: 600,
    },
    simpleContact: {
      display: 'flex',
      flexDirection: 'column',
      gap: 2,
      alignItems: 'center',
    },
    simpleContactItem: {
      textAlign: 'center',
    },
  },
  compact: {
    title: {
      fontSize: '1.75rem',
      fontWeight: 600,
      mb: 2,
    },
    description: {
      color: '#666',
      fontSize: '0.875rem',
      lineHeight: 1.5,
    },
    card: {
      p: 2,
      borderRadius: 8,
      textAlign: 'center',
      bgcolor: '#f8f9fa',
      elevation: 1,
    },
    iconContainer: {
      mb: 1,
    },
    methodTitle: {
      color: '#333',
      fontWeight: 600,
      fontSize: '1.25rem',
    },
    methodDescription: {
      color: '#666',
      fontSize: '0.875rem',
      lineHeight: 1.4,
    },
    contactInfo: {
      mb: 1.5,
    },
    actionButton: {
      borderRadius: '20px',
      px: 2,
      py: 0.5,
      fontSize: '0.875rem',
    },
    simpleContact: {
      display: 'flex',
      flexDirection: 'column',
      gap: 1.5,
      alignItems: 'center',
    },
    simpleContactItem: {
      textAlign: 'center',
    },
  },
  elevated: {
    title: {
      fontSize: '2.5rem',
      fontWeight: 700,
      mb: 4,
    },
    description: {
      color: '#666',
      fontSize: '1.125rem',
      lineHeight: 1.7,
    },
    card: {
      p: 4,
      borderRadius: 16,
      textAlign: 'center',
      bgcolor: '#fff',
      elevation: 4,
      boxShadow: '0 8px 32px rgba(0,0,0,0.1)',
      transition: 'all 0.3s ease-in-out',
      '&:hover': {
        transform: 'translateY(-8px)',
        boxShadow: '0 16px 48px rgba(0,0,0,0.15)',
      },
    },
    iconContainer: {
      mb: 3,
    },
    methodTitle: {
      color: '#333',
      fontWeight: 700,
      fontSize: '1.75rem',
    },
    methodDescription: {
      color: '#666',
      fontSize: '1rem',
      lineHeight: 1.6,
    },
    contactInfo: {
      mb: 3,
    },
    actionButton: {
      borderRadius: '30px',
      px: 4,
      py: 1.5,
      fontSize: '1rem',
      fontWeight: 600,
    },
    simpleContact: {
      display: 'flex',
      flexDirection: 'column',
      gap: 3,
      alignItems: 'center',
    },
    simpleContactItem: {
      textAlign: 'center',
    },
  },
  minimal: {
    title: {
      fontSize: '1.5rem',
      fontWeight: 500,
      mb: 2,
    },
    description: {
      color: '#666',
      fontSize: '0.875rem',
      lineHeight: 1.4,
    },
    card: {
      p: 1.5,
      borderRadius: 4,
      textAlign: 'center',
      bgcolor: 'transparent',
      elevation: 0,
      border: '1px solid #e0e0e0',
    },
    iconContainer: {
      mb: 1,
    },
    methodTitle: {
      color: '#333',
      fontWeight: 500,
      fontSize: '1.125rem',
    },
    methodDescription: {
      color: '#666',
      fontSize: '0.75rem',
      lineHeight: 1.3,
    },
    contactInfo: {
      mb: 1,
    },
    actionButton: {
      borderRadius: '4px',
      px: 2,
      py: 0.5,
      fontSize: '0.75rem',
    },
    simpleContact: {
      display: 'flex',
      flexDirection: 'column',
      gap: 1,
      alignItems: 'center',
    },
    simpleContactItem: {
      textAlign: 'center',
    },
  },
  classic: {
    title: {
      fontSize: '2rem',
      fontWeight: 600,
      mb: 3,
      color: '#1976d2',
    },
    description: {
      color: '#1976d2',
      lineHeight: 1.6,
    },
    card: {
      p: 3,
      borderRadius: 4,
      textAlign: 'center',
      bgcolor: '#e3f2fd',
      elevation: 2,
      border: '1px solid #1976d2',
    },
    iconContainer: {
      mb: 2,
    },
    methodTitle: {
      color: '#1976d2',
      fontWeight: 600,
      fontSize: '1.5rem',
    },
    methodDescription: {
      color: '#1976d2',
      lineHeight: 1.5,
    },
    contactInfo: {
      mb: 2,
    },
    actionButton: {
      borderRadius: '4px',
      px: 3,
      py: 1,
      fontWeight: 600,
      borderColor: '#1976d2',
      color: '#1976d2',
    },
    simpleContact: {
      display: 'flex',
      flexDirection: 'column',
      gap: 2,
      alignItems: 'center',
    },
    simpleContactItem: {
      textAlign: 'center',
    },
  },
  modern: {
    title: {
      fontSize: '2.5rem',
      fontWeight: 800,
      mb: 4,
      color: '#000',
    },
    description: {
      color: '#000',
      fontSize: '1.125rem',
      lineHeight: 1.7,
    },
    card: {
      p: 4,
      borderRadius: 12,
      textAlign: 'center',
      bgcolor: '#fff',
      elevation: 4,
      boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
      transition: 'all 0.3s ease-in-out',
      '&:hover': {
        transform: 'translateY(-8px)',
        boxShadow: '0 16px 48px rgba(0,0,0,0.2)',
      },
    },
    iconContainer: {
      mb: 3,
    },
    methodTitle: {
      color: '#000',
      fontWeight: 800,
      fontSize: '1.75rem',
    },
    methodDescription: {
      color: '#000',
      fontSize: '1rem',
      lineHeight: 1.6,
    },
    contactInfo: {
      mb: 3,
    },
    actionButton: {
      borderRadius: '30px',
      px: 4,
      py: 1.5,
      fontSize: '1rem',
      fontWeight: 600,
      borderColor: '#000',
      color: '#000',
    },
    simpleContact: {
      display: 'flex',
      flexDirection: 'column',
      gap: 3,
      alignItems: 'center',
    },
    simpleContactItem: {
      textAlign: 'center',
    },
  },
  bootstrap: {
    title: {
      fontSize: '2rem',
      fontWeight: 600,
      mb: 3,
      color: '#0d6efd',
    },
    description: {
      color: '#0d6efd',
      lineHeight: 1.6,
    },
    card: {
      p: 3,
      borderRadius: '0.375rem',
      textAlign: 'center',
      bgcolor: '#e7f3ff',
      elevation: 2,
      border: '1px solid #0d6efd',
    },
    iconContainer: {
      mb: 2,
    },
    methodTitle: {
      color: '#0d6efd',
      fontWeight: 600,
      fontSize: '1.5rem',
    },
    methodDescription: {
      color: '#0d6efd',
      lineHeight: 1.5,
    },
    contactInfo: {
      mb: 2,
    },
    actionButton: {
      borderRadius: '0.375rem',
      px: 3,
      py: 1,
      fontWeight: 600,
      borderColor: '#0d6efd',
      color: '#0d6efd',
    },
    simpleContact: {
      display: 'flex',
      flexDirection: 'column',
      gap: 2,
      alignItems: 'center',
    },
    simpleContactItem: {
      textAlign: 'center',
    },
  },
  grayscale: {
    title: {
      fontSize: '2rem',
      fontWeight: 600,
      mb: 3,
      color: '#424242',
    },
    description: {
      color: '#424242',
      lineHeight: 1.6,
    },
    card: {
      p: 3,
      borderRadius: 4,
      textAlign: 'center',
      bgcolor: '#f5f5f5',
      elevation: 2,
      border: '1px solid #424242',
    },
    iconContainer: {
      mb: 2,
    },
    methodTitle: {
      color: '#424242',
      fontWeight: 600,
      fontSize: '1.5rem',
    },
    methodDescription: {
      color: '#424242',
      lineHeight: 1.5,
    },
    contactInfo: {
      mb: 2,
    },
    actionButton: {
      borderRadius: '4px',
      px: 3,
      py: 1,
      fontWeight: 600,
      borderColor: '#424242',
      color: '#424242',
    },
    simpleContact: {
      display: 'flex',
      flexDirection: 'column',
      gap: 2,
      alignItems: 'center',
    },
    simpleContactItem: {
      textAlign: 'center',
    },
  },
}; 