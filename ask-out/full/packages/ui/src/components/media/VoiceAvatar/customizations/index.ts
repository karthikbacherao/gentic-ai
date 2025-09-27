import { Theme } from '@mui/material/styles';

export interface VoiceAvatarCustomization {
  container: any;
  title: any;
  statusText: any;
  listeningColor: string;
  idleColor: string;
  buttonContainer: any;
  primaryButton: any;
  secondaryButton: any;
  transcript: any;
  loader: any;
  responseLabel: any;
  responseText: any;
  clearButton: any;
}

export interface VoiceAvatarCustomizationsType {
  common: VoiceAvatarCustomization;
  standard: VoiceAvatarCustomization;
  compact: VoiceAvatarCustomization;
  elevated: VoiceAvatarCustomization;
  minimal: VoiceAvatarCustomization;
  classic: VoiceAvatarCustomization;
  modern: VoiceAvatarCustomization;
  bootstrap: VoiceAvatarCustomization;
  grayscale: VoiceAvatarCustomization;
}

export const VoiceAvatarCustomizations: VoiceAvatarCustomizationsType = {
  common: {
    container: {
      p: 3,
      maxWidth: 500,
      m: 'auto',
      textAlign: 'center',
    },
    title: {
      mb: 2,
    },
    statusText: {
      my: 2,
    },
    listeningColor: 'green',
    idleColor: 'gray',
    buttonContainer: {
      display: 'flex',
      gap: 2,
      justifyContent: 'center',
      mb: 2,
    },
    primaryButton: {},
    secondaryButton: {},
    transcript: {
      mt: 2,
      fontStyle: 'italic',
    },
    loader: {
      mt: 2,
    },
    responseLabel: {
      mt: 2,
    },
    responseText: {
      fontStyle: 'italic',
      color: 'blue',
    },
    clearButton: {
      mt: 2,
    },
  },
  standard: {
    container: {
      p: 4,
      maxWidth: 600,
      borderRadius: 8,
      boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
      textAlign: 'center',
    },
    title: {
      mb: 3,
      fontWeight: 600,
      color: '#333',
    },
    statusText: {
      my: 3,
      fontSize: '1.1rem',
      fontWeight: 500,
    },
    listeningColor: '#2e7d32',
    idleColor: '#666',
    buttonContainer: {
      display: 'flex',
      gap: 2,
      justifyContent: 'center',
      mb: 3,
      flexWrap: 'wrap',
    },
    primaryButton: {
      px: 4,
      py: 1.5,
      borderRadius: 25,
      fontWeight: 600,
      textTransform: 'none',
      '&:hover': {
        transform: 'translateY(-1px)',
      },
    },
    secondaryButton: {
      px: 4,
      py: 1.5,
      borderRadius: 25,
      fontWeight: 600,
      textTransform: 'none',
      '&:hover': {
        transform: 'translateY(-1px)',
      },
    },
    transcript: {
      mt: 3,
      fontStyle: 'italic',
      backgroundColor: '#f5f5f5',
      p: 2,
      borderRadius: 4,
      color: '#333',
    },
    loader: {
      mt: 3,
      color: '#1976d2',
    },
    responseLabel: {
      mt: 3,
      fontWeight: 600,
      color: '#333',
    },
    responseText: {
      fontStyle: 'italic',
      color: '#1976d2',
      backgroundColor: '#e3f2fd',
      p: 2,
      borderRadius: 4,
      mt: 1,
    },
    clearButton: {
      mt: 3,
      borderRadius: 20,
      textTransform: 'none',
      fontWeight: 600,
    },
  },
  compact: {
    container: {
      p: 2,
      maxWidth: 400,
      borderRadius: 6,
      boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
      textAlign: 'center',
    },
    title: {
      mb: 2,
      fontWeight: 600,
      color: '#333',
      fontSize: '1.25rem',
    },
    statusText: {
      my: 2,
      fontSize: '0.875rem',
      fontWeight: 500,
    },
    listeningColor: '#2e7d32',
    idleColor: '#666',
    buttonContainer: {
      display: 'flex',
      gap: 1,
      justifyContent: 'center',
      mb: 2,
      flexWrap: 'wrap',
    },
    primaryButton: {
      px: 3,
      py: 1,
      borderRadius: 20,
      fontWeight: 600,
      textTransform: 'none',
      fontSize: '0.875rem',
    },
    secondaryButton: {
      px: 3,
      py: 1,
      borderRadius: 20,
      fontWeight: 600,
      textTransform: 'none',
      fontSize: '0.875rem',
    },
    transcript: {
      mt: 2,
      fontStyle: 'italic',
      backgroundColor: '#f5f5f5',
      p: 1.5,
      borderRadius: 4,
      color: '#333',
      fontSize: '0.875rem',
    },
    loader: {
      mt: 2,
      color: '#1976d2',
    },
    responseLabel: {
      mt: 2,
      fontWeight: 600,
      color: '#333',
      fontSize: '0.875rem',
    },
    responseText: {
      fontStyle: 'italic',
      color: '#1976d2',
      backgroundColor: '#e3f2fd',
      p: 1.5,
      borderRadius: 4,
      mt: 1,
      fontSize: '0.75rem',
    },
    clearButton: {
      mt: 2,
      borderRadius: 16,
      textTransform: 'none',
      fontWeight: 600,
      fontSize: '0.875rem',
    },
  },
  elevated: {
    container: {
      p: 6,
      maxWidth: 700,
      borderRadius: 12,
      boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
      textAlign: 'center',
    },
    title: {
      mb: 4,
      fontWeight: 700,
      color: '#1976d2',
      fontSize: '2rem',
    },
    statusText: {
      my: 4,
      fontSize: '1.25rem',
      fontWeight: 600,
    },
    listeningColor: '#2e7d32',
    idleColor: '#666',
    buttonContainer: {
      display: 'flex',
      gap: 3,
      justifyContent: 'center',
      mb: 4,
      flexWrap: 'wrap',
    },
    primaryButton: {
      px: 6,
      py: 2,
      borderRadius: 30,
      fontWeight: 700,
      textTransform: 'none',
      fontSize: '1.1rem',
      '&:hover': {
        transform: 'translateY(-2px)',
        boxShadow: '0 4px 12px rgba(25, 118, 210, 0.3)',
      },
    },
    secondaryButton: {
      px: 6,
      py: 2,
      borderRadius: 30,
      fontWeight: 700,
      textTransform: 'none',
      fontSize: '1.1rem',
      '&:hover': {
        transform: 'translateY(-2px)',
        boxShadow: '0 4px 12px rgba(156, 39, 176, 0.3)',
      },
    },
    transcript: {
      mt: 4,
      fontStyle: 'italic',
      backgroundColor: '#e3f2fd',
      p: 3,
      borderRadius: 8,
      color: '#1976d2',
      fontSize: '1rem',
      border: '1px solid #bbdefb',
    },
    loader: {
      mt: 4,
      color: '#1976d2',
    },
    responseLabel: {
      mt: 4,
      fontWeight: 700,
      color: '#1976d2',
      fontSize: '1.25rem',
    },
    responseText: {
      fontStyle: 'italic',
      color: '#1976d2',
      backgroundColor: '#f8fbff',
      p: 3,
      borderRadius: 8,
      mt: 2,
      fontSize: '1rem',
      border: '2px solid #e3f2fd',
    },
    clearButton: {
      mt: 4,
      borderRadius: 25,
      textTransform: 'none',
      fontWeight: 700,
      fontSize: '1rem',
      '&:hover': {
        transform: 'translateY(-1px)',
      },
    },
  },
  minimal: {
    container: {
      p: 2,
      maxWidth: 350,
      borderRadius: 4,
      boxShadow: 'none',
      border: '1px solid #e0e0e0',
      textAlign: 'center',
    },
    title: {
      mb: 1.5,
      fontWeight: 500,
      color: '#666',
      fontSize: '1rem',
    },
    statusText: {
      my: 1.5,
      fontSize: '0.75rem',
      fontWeight: 400,
    },
    listeningColor: '#2e7d32',
    idleColor: '#999',
    buttonContainer: {
      display: 'flex',
      gap: 0.5,
      justifyContent: 'center',
      mb: 1.5,
      flexWrap: 'wrap',
    },
    primaryButton: {
      px: 2,
      py: 0.5,
      borderRadius: 12,
      fontWeight: 400,
      textTransform: 'none',
      fontSize: '0.75rem',
    },
    secondaryButton: {
      px: 2,
      py: 0.5,
      borderRadius: 12,
      fontWeight: 400,
      textTransform: 'none',
      fontSize: '0.75rem',
    },
    transcript: {
      mt: 1.5,
      fontStyle: 'italic',
      backgroundColor: '#f9f9f9',
      p: 1,
      borderRadius: 2,
      color: '#666',
      fontSize: '0.625rem',
    },
    loader: {
      mt: 1.5,
      color: '#999',
    },
    responseLabel: {
      mt: 1.5,
      fontWeight: 400,
      color: '#666',
      fontSize: '0.75rem',
    },
    responseText: {
      fontStyle: 'italic',
      color: '#666',
      backgroundColor: '#f9f9f9',
      p: 1,
      borderRadius: 2,
      mt: 0.5,
      fontSize: '0.625rem',
    },
    clearButton: {
      mt: 1.5,
      borderRadius: 8,
      textTransform: 'none',
      fontWeight: 400,
      fontSize: '0.625rem',
    },
  },
  classic: {
    container: {
      p: 4,
      maxWidth: 600,
      borderRadius: 4,
      boxShadow: '0 2px 8px rgba(25, 118, 210, 0.1)',
      textAlign: 'center',
      border: '2px solid #1976d2',
    },
    title: {
      mb: 3,
      fontWeight: 600,
      color: '#1976d2',
    },
    statusText: {
      my: 3,
      fontSize: '1.1rem',
      fontWeight: 500,
    },
    listeningColor: '#2e7d32',
    idleColor: '#1976d2',
    buttonContainer: {
      display: 'flex',
      gap: 2,
      justifyContent: 'center',
      mb: 3,
      flexWrap: 'wrap',
    },
    primaryButton: {
      px: 4,
      py: 1.5,
      borderRadius: 4,
      fontWeight: 600,
      textTransform: 'none',
      '&:hover': {
        backgroundColor: '#1565c0',
      },
    },
    secondaryButton: {
      px: 4,
      py: 1.5,
      borderRadius: 4,
      fontWeight: 600,
      textTransform: 'none',
      borderColor: '#1976d2',
      color: '#1976d2',
      '&:hover': {
        backgroundColor: '#e3f2fd',
      },
    },
    transcript: {
      mt: 3,
      fontStyle: 'italic',
      backgroundColor: '#e3f2fd',
      p: 2,
      borderRadius: 4,
      color: '#1976d2',
      border: '1px solid #bbdefb',
    },
    loader: {
      mt: 3,
      color: '#1976d2',
    },
    responseLabel: {
      mt: 3,
      fontWeight: 600,
      color: '#1976d2',
    },
    responseText: {
      fontStyle: 'italic',
      color: '#1976d2',
      backgroundColor: '#f8fbff',
      p: 2,
      borderRadius: 4,
      mt: 1,
      border: '1px solid #e3f2fd',
    },
    clearButton: {
      mt: 3,
      borderRadius: 4,
      textTransform: 'none',
      fontWeight: 600,
      borderColor: '#f44336',
      color: '#f44336',
      '&:hover': {
        backgroundColor: '#ffebee',
      },
    },
  },
  modern: {
    container: {
      p: 6,
      maxWidth: 700,
      borderRadius: 12,
      boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
      textAlign: 'center',
    },
    title: {
      mb: 4,
      fontWeight: 800,
      color: '#000',
      fontSize: '2rem',
    },
    statusText: {
      my: 4,
      fontSize: '1.25rem',
      fontWeight: 600,
    },
    listeningColor: '#000',
    idleColor: '#666',
    buttonContainer: {
      display: 'flex',
      gap: 3,
      justifyContent: 'center',
      mb: 4,
      flexWrap: 'wrap',
    },
    primaryButton: {
      px: 6,
      py: 2,
      borderRadius: 30,
      fontWeight: 800,
      textTransform: 'none',
      fontSize: '1.1rem',
      backgroundColor: '#000',
      '&:hover': {
        backgroundColor: '#333',
        transform: 'translateY(-2px)',
        boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
      },
    },
    secondaryButton: {
      px: 6,
      py: 2,
      borderRadius: 30,
      fontWeight: 800,
      textTransform: 'none',
      fontSize: '1.1rem',
      borderColor: '#000',
      color: '#000',
      '&:hover': {
        backgroundColor: '#f0f0f0',
        transform: 'translateY(-2px)',
        boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
      },
    },
    transcript: {
      mt: 4,
      fontStyle: 'italic',
      backgroundColor: '#f0f0f0',
      p: 3,
      borderRadius: 8,
      color: '#000',
      fontSize: '1rem',
      border: '1px solid #e0e0e0',
    },
    loader: {
      mt: 4,
      color: '#000',
    },
    responseLabel: {
      mt: 4,
      fontWeight: 800,
      color: '#000',
      fontSize: '1.25rem',
    },
    responseText: {
      fontStyle: 'italic',
      color: '#000',
      backgroundColor: '#f9f9f9',
      p: 3,
      borderRadius: 8,
      mt: 2,
      fontSize: '1rem',
      border: '2px solid #f0f0f0',
    },
    clearButton: {
      mt: 4,
      borderRadius: 25,
      textTransform: 'none',
      fontWeight: 800,
      fontSize: '1rem',
      borderColor: '#000',
      color: '#000',
      '&:hover': {
        backgroundColor: '#f0f0f0',
        transform: 'translateY(-1px)',
      },
    },
  },
  bootstrap: {
    container: {
      p: 4,
      maxWidth: 600,
      borderRadius: '0.375rem',
      boxShadow: '0 2px 8px rgba(13, 110, 253, 0.1)',
      textAlign: 'center',
      border: '2px solid #0d6efd',
    },
    title: {
      mb: 3,
      fontWeight: 600,
      color: '#0d6efd',
    },
    statusText: {
      my: 3,
      fontSize: '1.1rem',
      fontWeight: 500,
    },
    listeningColor: '#198754',
    idleColor: '#0d6efd',
    buttonContainer: {
      display: 'flex',
      gap: 2,
      justifyContent: 'center',
      mb: 3,
      flexWrap: 'wrap',
    },
    primaryButton: {
      px: 4,
      py: 1.5,
      borderRadius: '0.375rem',
      fontWeight: 600,
      textTransform: 'none',
      backgroundColor: '#0d6efd',
      '&:hover': {
        backgroundColor: '#0b5ed7',
      },
    },
    secondaryButton: {
      px: 4,
      py: 1.5,
      borderRadius: '0.375rem',
      fontWeight: 600,
      textTransform: 'none',
      borderColor: '#0d6efd',
      color: '#0d6efd',
      '&:hover': {
        backgroundColor: '#e7f3ff',
      },
    },
    transcript: {
      mt: 3,
      fontStyle: 'italic',
      backgroundColor: '#e7f3ff',
      p: 2,
      borderRadius: '0.375rem',
      color: '#0d6efd',
      border: '1px solid #cce7ff',
    },
    loader: {
      mt: 3,
      color: '#0d6efd',
    },
    responseLabel: {
      mt: 3,
      fontWeight: 600,
      color: '#0d6efd',
    },
    responseText: {
      fontStyle: 'italic',
      color: '#0d6efd',
      backgroundColor: '#f8fbff',
      p: 2,
      borderRadius: '0.375rem',
      mt: 1,
      border: '1px solid #e7f3ff',
    },
    clearButton: {
      mt: 3,
      borderRadius: '0.375rem',
      textTransform: 'none',
      fontWeight: 600,
      borderColor: '#dc3545',
      color: '#dc3545',
      '&:hover': {
        backgroundColor: '#f8d7da',
      },
    },
  },
  grayscale: {
    container: {
      p: 4,
      maxWidth: 600,
      borderRadius: 4,
      boxShadow: '0 2px 8px rgba(66, 66, 66, 0.1)',
      textAlign: 'center',
      border: '2px solid #424242',
    },
    title: {
      mb: 3,
      fontWeight: 600,
      color: '#424242',
    },
    statusText: {
      my: 3,
      fontSize: '1.1rem',
      fontWeight: 500,
    },
    listeningColor: '#2e7d32',
    idleColor: '#424242',
    buttonContainer: {
      display: 'flex',
      gap: 2,
      justifyContent: 'center',
      mb: 3,
      flexWrap: 'wrap',
    },
    primaryButton: {
      px: 4,
      py: 1.5,
      borderRadius: 4,
      fontWeight: 600,
      textTransform: 'none',
      backgroundColor: '#424242',
      '&:hover': {
        backgroundColor: '#616161',
      },
    },
    secondaryButton: {
      px: 4,
      py: 1.5,
      borderRadius: 4,
      fontWeight: 600,
      textTransform: 'none',
      borderColor: '#424242',
      color: '#424242',
      '&:hover': {
        backgroundColor: '#f5f5f5',
      },
    },
    transcript: {
      mt: 3,
      fontStyle: 'italic',
      backgroundColor: '#f5f5f5',
      p: 2,
      borderRadius: 4,
      color: '#424242',
      border: '1px solid #e0e0e0',
    },
    loader: {
      mt: 3,
      color: '#424242',
    },
    responseLabel: {
      mt: 3,
      fontWeight: 600,
      color: '#424242',
    },
    responseText: {
      fontStyle: 'italic',
      color: '#424242',
      backgroundColor: '#fafafa',
      p: 2,
      borderRadius: 4,
      mt: 1,
      border: '1px solid #f5f5f5',
    },
    clearButton: {
      mt: 3,
      borderRadius: 4,
      textTransform: 'none',
      fontWeight: 600,
      borderColor: '#6c757d',
      color: '#6c757d',
      '&:hover': {
        backgroundColor: '#f8f9fa',
      },
    },
  },
}; 