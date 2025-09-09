import { Theme } from '@mui/material/styles';

export interface LoginCustomization {
  paper: any;
  title: any;
  socialContainer: any;
  socialButton: any;
  divider: any;
  emailContainer: any;
  emailTitle: any;
  emailField: any;
  emailButton: any;
}

export interface LoginCustomizationsType {
  common: LoginCustomization;
  standard: LoginCustomization;
  compact: LoginCustomization;
  elevated: LoginCustomization;
  minimal: LoginCustomization;
  classic: LoginCustomization;
  modern: LoginCustomization;
  bootstrap: LoginCustomization;
  grayscale: LoginCustomization;
}

export const LoginCustomizations: LoginCustomizationsType = {
  common: {
    paper: {
      marginTop: '20px',
      alignItems: 'center',
      padding: '30px',
      backgroundColor: '#fff',
    },
    title: {},
    socialContainer: {
      bgcolor: '#eee',
      padding: '10px',
      marginTop: '10px',
    },
    socialButton: {
      margin: '16px 0',
    },
    divider: {
      color: '#000',
      marginY: 2,
      fontSize: '20px',
    },
    emailContainer: {
      bgcolor: '#eee',
      padding: '20px',
    },
    emailTitle: {},
    emailField: {},
    emailButton: {
      mt: 2,
    },
  },
  standard: {
    paper: {
      marginTop: '20px',
      alignItems: 'center',
      padding: '30px',
      backgroundColor: '#fff',
      borderRadius: '8px',
    },
    title: {
      marginBottom: '20px',
    },
    socialContainer: {
      bgcolor: '#f5f5f5',
      padding: '15px',
      marginTop: '15px',
      borderRadius: '4px',
    },
    socialButton: {
      margin: '12px 0',
      borderRadius: '20px',
    },
    divider: {
      color: '#666',
      marginY: 3,
      fontSize: '18px',
    },
    emailContainer: {
      bgcolor: '#f5f5f5',
      padding: '20px',
      borderRadius: '4px',
    },
    emailTitle: {
      marginBottom: '15px',
    },
    emailField: {},
    emailButton: {
      mt: 2,
      borderRadius: '20px',
    },
  },
  compact: {
    paper: {
      marginTop: '10px',
      alignItems: 'center',
      padding: '20px',
      backgroundColor: '#fff',
      borderRadius: '4px',
    },
    title: {
      marginBottom: '15px',
      fontSize: '1.25rem',
    },
    socialContainer: {
      bgcolor: '#f5f5f5',
      padding: '10px',
      marginTop: '10px',
      borderRadius: '4px',
    },
    socialButton: {
      margin: '8px 0',
      borderRadius: '15px',
      fontSize: '0.875rem',
    },
    divider: {
      color: '#666',
      marginY: 2,
      fontSize: '16px',
    },
    emailContainer: {
      bgcolor: '#f5f5f5',
      padding: '15px',
      borderRadius: '4px',
    },
    emailTitle: {
      marginBottom: '10px',
      fontSize: '1rem',
    },
    emailField: {},
    emailButton: {
      mt: 1.5,
      borderRadius: '15px',
      fontSize: '0.875rem',
    },
  },
  elevated: {
    paper: {
      marginTop: '20px',
      alignItems: 'center',
      padding: '40px',
      backgroundColor: '#fff',
      borderRadius: '12px',
      boxShadow: '0 8px 32px rgba(0,0,0,0.1)',
    },
    title: {
      marginBottom: '30px',
      fontWeight: 600,
    },
    socialContainer: {
      bgcolor: '#f8f9fa',
      padding: '20px',
      marginTop: '20px',
      borderRadius: '8px',
      border: '1px solid #e9ecef',
    },
    socialButton: {
      margin: '16px 0',
      borderRadius: '25px',
      boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
    },
    divider: {
      color: '#666',
      marginY: 4,
      fontSize: '20px',
    },
    emailContainer: {
      bgcolor: '#f8f9fa',
      padding: '25px',
      borderRadius: '8px',
      border: '1px solid #e9ecef',
    },
    emailTitle: {
      marginBottom: '20px',
      fontWeight: 500,
    },
    emailField: {},
    emailButton: {
      mt: 3,
      borderRadius: '25px',
      boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
    },
  },
  minimal: {
    paper: {
      marginTop: '10px',
      alignItems: 'center',
      padding: '20px',
      backgroundColor: 'transparent',
      boxShadow: 'none',
    },
    title: {
      marginBottom: '20px',
      fontSize: '1.5rem',
    },
    socialContainer: {
      bgcolor: 'transparent',
      padding: '10px',
      marginTop: '10px',
    },
    socialButton: {
      margin: '8px 0',
      borderRadius: '20px',
      border: '1px solid #ddd',
    },
    divider: {
      color: '#999',
      marginY: 2,
      fontSize: '14px',
    },
    emailContainer: {
      bgcolor: 'transparent',
      padding: '15px',
    },
    emailTitle: {
      marginBottom: '15px',
      fontSize: '1rem',
    },
    emailField: {},
    emailButton: {
      mt: 2,
      borderRadius: '20px',
      border: '1px solid #ddd',
    },
  },
  classic: {
    paper: {
      marginTop: '20px',
      alignItems: 'center',
      padding: '30px',
      backgroundColor: '#fff',
      borderRadius: '4px',
      border: '1px solid #1976d2',
    },
    title: {
      marginBottom: '20px',
      color: '#1976d2',
    },
    socialContainer: {
      bgcolor: '#e3f2fd',
      padding: '15px',
      marginTop: '15px',
      borderRadius: '4px',
    },
    socialButton: {
      margin: '12px 0',
      borderRadius: '4px',
      backgroundColor: '#1976d2',
    },
    divider: {
      color: '#1976d2',
      marginY: 3,
      fontSize: '18px',
    },
    emailContainer: {
      bgcolor: '#e3f2fd',
      padding: '20px',
      borderRadius: '4px',
    },
    emailTitle: {
      marginBottom: '15px',
      color: '#1976d2',
    },
    emailField: {},
    emailButton: {
      mt: 2,
      borderRadius: '4px',
      backgroundColor: '#1976d2',
    },
  },
  modern: {
    paper: {
      marginTop: '20px',
      alignItems: 'center',
      padding: '40px',
      backgroundColor: '#fff',
      borderRadius: '12px',
      boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
    },
    title: {
      marginBottom: '30px',
      fontWeight: 600,
      color: '#000',
    },
    socialContainer: {
      bgcolor: '#f5f5f5',
      padding: '20px',
      marginTop: '20px',
      borderRadius: '8px',
    },
    socialButton: {
      margin: '16px 0',
      borderRadius: '25px',
      backgroundColor: '#000',
    },
    divider: {
      color: '#666',
      marginY: 4,
      fontSize: '20px',
    },
    emailContainer: {
      bgcolor: '#f5f5f5',
      padding: '25px',
      borderRadius: '8px',
    },
    emailTitle: {
      marginBottom: '20px',
      fontWeight: 500,
      color: '#000',
    },
    emailField: {},
    emailButton: {
      mt: 3,
      borderRadius: '25px',
      backgroundColor: '#000',
    },
  },
  bootstrap: {
    paper: {
      marginTop: '20px',
      alignItems: 'center',
      padding: '30px',
      backgroundColor: '#fff',
      borderRadius: '0.375rem',
      border: '1px solid #0d6efd',
    },
    title: {
      marginBottom: '20px',
      color: '#0d6efd',
    },
    socialContainer: {
      bgcolor: '#e7f3ff',
      padding: '15px',
      marginTop: '15px',
      borderRadius: '0.375rem',
    },
    socialButton: {
      margin: '12px 0',
      borderRadius: '0.375rem',
      backgroundColor: '#0d6efd',
    },
    divider: {
      color: '#0d6efd',
      marginY: 3,
      fontSize: '18px',
    },
    emailContainer: {
      bgcolor: '#e7f3ff',
      padding: '20px',
      borderRadius: '0.375rem',
    },
    emailTitle: {
      marginBottom: '15px',
      color: '#0d6efd',
    },
    emailField: {},
    emailButton: {
      mt: 2,
      borderRadius: '0.375rem',
      backgroundColor: '#0d6efd',
    },
  },
  grayscale: {
    paper: {
      marginTop: '20px',
      alignItems: 'center',
      padding: '30px',
      backgroundColor: '#fff',
      borderRadius: '4px',
      border: '1px solid #424242',
    },
    title: {
      marginBottom: '20px',
      color: '#424242',
    },
    socialContainer: {
      bgcolor: '#f5f5f5',
      padding: '15px',
      marginTop: '15px',
      borderRadius: '4px',
    },
    socialButton: {
      margin: '12px 0',
      borderRadius: '4px',
      backgroundColor: '#424242',
    },
    divider: {
      color: '#424242',
      marginY: 3,
      fontSize: '18px',
    },
    emailContainer: {
      bgcolor: '#f5f5f5',
      padding: '20px',
      borderRadius: '4px',
    },
    emailTitle: {
      marginBottom: '15px',
      color: '#424242',
    },
    emailField: {},
    emailButton: {
      mt: 2,
      borderRadius: '4px',
      backgroundColor: '#424242',
    },
  },
}; 