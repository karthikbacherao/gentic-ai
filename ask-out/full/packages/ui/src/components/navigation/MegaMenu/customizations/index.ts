import { Theme } from '@mui/material/styles';

export interface MegaMenuCustomization {
  container: any;
  closeButtonContainer: any;
  closeButton: any;
  headerContainer: any;
  title: any;
  description: any;
  verticalDivider: any;
  itemsContainer: any;
  itemWrapper: any;
  menuItem: any;
  itemDescription: any;
  horizontalDivider: any;
}

export interface MegaMenuCustomizationsType {
  common: MegaMenuCustomization;
  standard: MegaMenuCustomization;
  compact: MegaMenuCustomization;
  elevated: MegaMenuCustomization;
  minimal: MegaMenuCustomization;
  classic: MegaMenuCustomization;
  modern: MegaMenuCustomization;
  bootstrap: MegaMenuCustomization;
  grayscale: MegaMenuCustomization;
}

export const MegaMenuCustomizations: MegaMenuCustomizationsType = {
  common: {
    container: {
      p: 4,
      background: 'linear-gradient(to right, #ddd, #ddd)',
    },
    closeButtonContainer: {
      display: { xs: 'block', md: 'none' },
    },
    closeButton: {},
    headerContainer: {
      mt: 0,
      p: 2,
      borderRadius: 2,
      boxShadow: 0,
    },
    title: {
      textAlign: 'center',
    },
    description: {
      color: 'textSecondary',
      textAlign: 'center',
    },
    verticalDivider: {
      mt: 2,
    },
    itemsContainer: {
      mt: 0,
      py: 1,
    },
    itemWrapper: {},
    menuItem: {
      width: '200px',
      borderRadius: 1,
      textAlign: 'center',
      px: 6,
      mb: 2,
      border: '2px solid',
    },
    itemDescription: {
      color: 'textSecondary',
      textAlign: 'center',
    },
    horizontalDivider: {
      bgcolor: '#fff',
      fontWeight: 600,
      color: '#fff',
      fontSize: '50px',
      m: 2,
      borderBottomWidth: 3,
    },
  },
  standard: {
    container: {
      p: 4,
      background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)',
      borderRadius: 8,
      boxShadow: '0 4px 16px rgba(0,0,0,0.1)',
    },
    closeButtonContainer: {
      display: { xs: 'block', md: 'none' },
    },
    closeButton: {
      color: '#666',
      '&:hover': {
        backgroundColor: 'rgba(0,0,0,0.1)',
      },
    },
    headerContainer: {
      mt: 0,
      p: 3,
      borderRadius: 8,
      backgroundColor: 'rgba(255,255,255,0.8)',
      boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
    },
    title: {
      textAlign: 'center',
      fontWeight: 700,
      color: '#333',
    },
    description: {
      color: '#666',
      textAlign: 'center',
      fontWeight: 500,
    },
    verticalDivider: {
      mt: 2,
      borderColor: 'rgba(0,0,0,0.2)',
    },
    itemsContainer: {
      mt: 0,
      py: 2,
    },
    itemWrapper: {
      mb: 2,
    },
    menuItem: {
      width: '220px',
      borderRadius: 8,
      textAlign: 'center',
      px: 4,
      py: 1.5,
      mb: 2,
      border: '2px solid',
      fontWeight: 600,
      textTransform: 'none',
      transition: 'all 0.3s ease',
      '&:hover': {
        transform: 'translateY(-2px)',
        boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
      },
    },
    itemDescription: {
      color: '#666',
      textAlign: 'center',
      fontWeight: 500,
      mt: 1,
    },
    horizontalDivider: {
      bgcolor: 'rgba(0,0,0,0.1)',
      m: 2,
      borderBottomWidth: 2,
    },
  },
  compact: {
    container: {
      p: 2,
      background: 'linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%)',
      borderRadius: 6,
      boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
    },
    closeButtonContainer: {
      display: { xs: 'block', md: 'none' },
    },
    closeButton: {
      color: '#666',
      '&:hover': {
        backgroundColor: 'rgba(0,0,0,0.1)',
      },
    },
    headerContainer: {
      mt: 0,
      p: 2,
      borderRadius: 6,
      backgroundColor: 'rgba(255,255,255,0.8)',
    },
    title: {
      textAlign: 'center',
      fontWeight: 600,
      color: '#333',
      fontSize: '1.5rem',
    },
    description: {
      color: '#666',
      textAlign: 'center',
      fontWeight: 500,
      fontSize: '0.875rem',
    },
    verticalDivider: {
      mt: 1,
      borderColor: 'rgba(0,0,0,0.1)',
    },
    itemsContainer: {
      mt: 0,
      py: 1,
    },
    itemWrapper: {
      mb: 1,
    },
    menuItem: {
      width: '180px',
      borderRadius: 6,
      textAlign: 'center',
      px: 3,
      py: 1,
      mb: 1,
      border: '1px solid',
      fontWeight: 600,
      textTransform: 'none',
      fontSize: '0.875rem',
      transition: 'all 0.2s ease',
      '&:hover': {
        transform: 'translateY(-1px)',
      },
    },
    itemDescription: {
      color: '#666',
      textAlign: 'center',
      fontWeight: 500,
      fontSize: '0.75rem',
      mt: 0.5,
    },
    horizontalDivider: {
      bgcolor: 'rgba(0,0,0,0.1)',
      m: 1,
      borderBottomWidth: 1,
    },
  },
  elevated: {
    container: {
      p: 6,
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      borderRadius: 12,
      boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
    },
    closeButtonContainer: {
      display: { xs: 'block', md: 'none' },
    },
    closeButton: {
      color: '#fff',
      '&:hover': {
        backgroundColor: 'rgba(255,255,255,0.2)',
      },
    },
    headerContainer: {
      mt: 0,
      p: 4,
      borderRadius: 12,
      backgroundColor: 'rgba(255,255,255,0.95)',
      boxShadow: '0 4px 16px rgba(0,0,0,0.1)',
    },
    title: {
      textAlign: 'center',
      fontWeight: 800,
      color: '#333',
      fontSize: '2rem',
    },
    description: {
      color: '#666',
      textAlign: 'center',
      fontWeight: 600,
      fontSize: '1.1rem',
    },
    verticalDivider: {
      mt: 3,
      borderColor: 'rgba(255,255,255,0.3)',
      borderWidth: 2,
    },
    itemsContainer: {
      mt: 0,
      py: 3,
    },
    itemWrapper: {
      mb: 3,
    },
    menuItem: {
      width: '250px',
      borderRadius: 12,
      textAlign: 'center',
      px: 6,
      py: 2,
      mb: 2,
      border: '3px solid',
      fontWeight: 700,
      textTransform: 'none',
      fontSize: '1rem',
      transition: 'all 0.3s ease',
      '&:hover': {
        transform: 'translateY(-4px)',
        boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
      },
    },
    itemDescription: {
      color: '#fff',
      textAlign: 'center',
      fontWeight: 600,
      fontSize: '0.875rem',
      mt: 1,
      textShadow: '0 1px 2px rgba(0,0,0,0.3)',
    },
    horizontalDivider: {
      bgcolor: 'rgba(255,255,255,0.3)',
      m: 3,
      borderBottomWidth: 3,
    },
  },
  minimal: {
    container: {
      p: 2,
      background: '#fff',
      border: '1px solid #e0e0e0',
    },
    closeButtonContainer: {
      display: { xs: 'block', md: 'none' },
    },
    closeButton: {
      color: '#999',
      '&:hover': {
        backgroundColor: '#f5f5f5',
      },
    },
    headerContainer: {
      mt: 0,
      p: 1.5,
      borderRadius: 4,
      backgroundColor: '#f9f9f9',
    },
    title: {
      textAlign: 'center',
      fontWeight: 500,
      color: '#666',
      fontSize: '1.25rem',
    },
    description: {
      color: '#999',
      textAlign: 'center',
      fontWeight: 400,
      fontSize: '0.875rem',
    },
    verticalDivider: {
      mt: 1,
      borderColor: '#e0e0e0',
    },
    itemsContainer: {
      mt: 0,
      py: 1,
    },
    itemWrapper: {
      mb: 1,
    },
    menuItem: {
      width: '160px',
      borderRadius: 4,
      textAlign: 'center',
      px: 2,
      py: 0.5,
      mb: 1,
      border: '1px solid',
      fontWeight: 400,
      textTransform: 'none',
      fontSize: '0.75rem',
      backgroundColor: '#f9f9f9',
      '&:hover': {
        backgroundColor: '#f0f0f0',
      },
    },
    itemDescription: {
      color: '#999',
      textAlign: 'center',
      fontWeight: 400,
      fontSize: '0.625rem',
      mt: 0.5,
    },
    horizontalDivider: {
      bgcolor: '#e0e0e0',
      m: 1,
      borderBottomWidth: 1,
    },
  },
  classic: {
    container: {
      p: 4,
      background: 'linear-gradient(135deg, #e3f2fd 0%, #bbdefb 100%)',
      borderRadius: 4,
      boxShadow: '0 2px 8px rgba(25, 118, 210, 0.1)',
      border: '2px solid #1976d2',
    },
    closeButtonContainer: {
      display: { xs: 'block', md: 'none' },
    },
    closeButton: {
      color: '#1976d2',
      '&:hover': {
        backgroundColor: 'rgba(25, 118, 210, 0.1)',
      },
    },
    headerContainer: {
      mt: 0,
      p: 3,
      borderRadius: 4,
      backgroundColor: 'rgba(255,255,255,0.9)',
      border: '1px solid #bbdefb',
    },
    title: {
      textAlign: 'center',
      fontWeight: 600,
      color: '#1976d2',
    },
    description: {
      color: '#1976d2',
      textAlign: 'center',
      fontWeight: 500,
    },
    verticalDivider: {
      mt: 2,
      borderColor: '#1976d2',
    },
    itemsContainer: {
      mt: 0,
      py: 2,
    },
    itemWrapper: {
      mb: 2,
    },
    menuItem: {
      width: '200px',
      borderRadius: 4,
      textAlign: 'center',
      px: 4,
      py: 1.5,
      mb: 2,
      border: '2px solid',
      fontWeight: 600,
      textTransform: 'none',
      '&:hover': {
        backgroundColor: '#e3f2fd',
      },
    },
    itemDescription: {
      color: '#1976d2',
      textAlign: 'center',
      fontWeight: 500,
      mt: 1,
    },
    horizontalDivider: {
      bgcolor: '#1976d2',
      m: 2,
      borderBottomWidth: 2,
    },
  },
  modern: {
    container: {
      p: 6,
      background: 'linear-gradient(135deg, #f0f0f0 0%, #e0e0e0 100%)',
      borderRadius: 12,
      boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
    },
    closeButtonContainer: {
      display: { xs: 'block', md: 'none' },
    },
    closeButton: {
      color: '#000',
      '&:hover': {
        backgroundColor: 'rgba(0,0,0,0.1)',
      },
    },
    headerContainer: {
      mt: 0,
      p: 4,
      borderRadius: 12,
      backgroundColor: 'rgba(255,255,255,0.95)',
      boxShadow: '0 4px 16px rgba(0,0,0,0.1)',
    },
    title: {
      textAlign: 'center',
      fontWeight: 800,
      color: '#000',
      fontSize: '2rem',
    },
    description: {
      color: '#666',
      textAlign: 'center',
      fontWeight: 600,
      fontSize: '1.1rem',
    },
    verticalDivider: {
      mt: 3,
      borderColor: 'rgba(0,0,0,0.2)',
      borderWidth: 2,
    },
    itemsContainer: {
      mt: 0,
      py: 3,
    },
    itemWrapper: {
      mb: 3,
    },
    menuItem: {
      width: '250px',
      borderRadius: 12,
      textAlign: 'center',
      px: 6,
      py: 2,
      mb: 2,
      border: '2px solid',
      fontWeight: 800,
      textTransform: 'none',
      fontSize: '1rem',
      transition: 'all 0.3s ease',
      '&:hover': {
        transform: 'translateY(-4px)',
        boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
      },
    },
    itemDescription: {
      color: '#000',
      textAlign: 'center',
      fontWeight: 600,
      fontSize: '0.875rem',
      mt: 1,
    },
    horizontalDivider: {
      bgcolor: 'rgba(0,0,0,0.2)',
      m: 3,
      borderBottomWidth: 2,
    },
  },
  bootstrap: {
    container: {
      p: 4,
      background: 'linear-gradient(135deg, #e7f3ff 0%, #cce7ff 100%)',
      borderRadius: '0.375rem',
      boxShadow: '0 2px 8px rgba(13, 110, 253, 0.1)',
      border: '2px solid #0d6efd',
    },
    closeButtonContainer: {
      display: { xs: 'block', md: 'none' },
    },
    closeButton: {
      color: '#0d6efd',
      '&:hover': {
        backgroundColor: 'rgba(13, 110, 253, 0.1)',
      },
    },
    headerContainer: {
      mt: 0,
      p: 3,
      borderRadius: '0.375rem',
      backgroundColor: 'rgba(255,255,255,0.9)',
      border: '1px solid #cce7ff',
    },
    title: {
      textAlign: 'center',
      fontWeight: 600,
      color: '#0d6efd',
    },
    description: {
      color: '#0d6efd',
      textAlign: 'center',
      fontWeight: 500,
    },
    verticalDivider: {
      mt: 2,
      borderColor: '#0d6efd',
    },
    itemsContainer: {
      mt: 0,
      py: 2,
    },
    itemWrapper: {
      mb: 2,
    },
    menuItem: {
      width: '200px',
      borderRadius: '0.375rem',
      textAlign: 'center',
      px: 4,
      py: 1.5,
      mb: 2,
      border: '2px solid',
      fontWeight: 600,
      textTransform: 'none',
      '&:hover': {
        backgroundColor: '#e7f3ff',
      },
    },
    itemDescription: {
      color: '#0d6efd',
      textAlign: 'center',
      fontWeight: 500,
      mt: 1,
    },
    horizontalDivider: {
      bgcolor: '#0d6efd',
      m: 2,
      borderBottomWidth: 2,
    },
  },
  grayscale: {
    container: {
      p: 4,
      background: 'linear-gradient(135deg, #f5f5f5 0%, #e0e0e0 100%)',
      borderRadius: 4,
      boxShadow: '0 2px 8px rgba(66, 66, 66, 0.1)',
      border: '2px solid #424242',
    },
    closeButtonContainer: {
      display: { xs: 'block', md: 'none' },
    },
    closeButton: {
      color: '#424242',
      '&:hover': {
        backgroundColor: 'rgba(66, 66, 66, 0.1)',
      },
    },
    headerContainer: {
      mt: 0,
      p: 3,
      borderRadius: 4,
      backgroundColor: 'rgba(255,255,255,0.9)',
      border: '1px solid #e0e0e0',
    },
    title: {
      textAlign: 'center',
      fontWeight: 600,
      color: '#424242',
    },
    description: {
      color: '#424242',
      textAlign: 'center',
      fontWeight: 500,
    },
    verticalDivider: {
      mt: 2,
      borderColor: '#424242',
    },
    itemsContainer: {
      mt: 0,
      py: 2,
    },
    itemWrapper: {
      mb: 2,
    },
    menuItem: {
      width: '200px',
      borderRadius: 4,
      textAlign: 'center',
      px: 4,
      py: 1.5,
      mb: 2,
      border: '2px solid',
      fontWeight: 600,
      textTransform: 'none',
      '&:hover': {
        backgroundColor: '#f5f5f5',
      },
    },
    itemDescription: {
      color: '#424242',
      textAlign: 'center',
      fontWeight: 500,
      mt: 1,
    },
    horizontalDivider: {
      bgcolor: '#424242',
      m: 2,
      borderBottomWidth: 2,
    },
  },
}; 