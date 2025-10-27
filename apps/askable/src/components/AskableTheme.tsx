import { createTheme } from '@mui/material/styles';

export const askableTheme = createTheme({
  palette: {
    primary: {
      main: '#667eea',
      light: '#8b9eff',
      dark: '#4c63d2',
      contrastText: '#ffffff',
    },
    secondary: {
      main: '#764ba2',
      light: '#9c7bb8',
      dark: '#5a3d7a',
      contrastText: '#ffffff',
    },
    background: {
      default: '#f8fafc',
      paper: '#ffffff',
    },
    text: {
      primary: '#1a202c',
      secondary: '#4a5568',
    },
  },
  typography: {
    fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
    h1: {
      fontWeight: 800,
      lineHeight: 1.1,
      fontSize: '3.5rem',
      WebkitFontSmoothing: 'antialiased',
      MozOsxFontSmoothing: 'grayscale',
      textRendering: 'optimizeLegibility',
    },
    h2: {
      fontWeight: 700,
      lineHeight: 1.2,
      fontSize: '2.5rem',
    },
    h3: {
      fontWeight: 600,
      lineHeight: 1.3,
      fontSize: '2rem',
    },
    h4: {
      fontWeight: 600,
      lineHeight: 1.4,
      fontSize: '1.5rem',
    },
    h5: {
      fontWeight: 600,
      lineHeight: 1.5,
      fontSize: '1.25rem',
    },
    h6: {
      fontWeight: 500,
      lineHeight: 1.5,
      fontSize: '1.125rem',
    },
    body1: {
      lineHeight: 1.6,
      fontSize: '1rem',
    },
    body2: {
      lineHeight: 1.6,
      fontSize: '0.875rem',
    },
    subtitle1: {
      lineHeight: 1.5,
      fontSize: '1rem',
      fontWeight: 500,
    },
    subtitle2: {
      lineHeight: 1.5,
      fontSize: '0.875rem',
      fontWeight: 500,
    },
  },
  spacing: 8,
  shape: {
    borderRadius: 12,
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 600,
          borderRadius: 8,
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 16,
        },
      },
    },
    MuiContainer: {
      styleOverrides: {
        root: {
          paddingLeft: 16,
          paddingRight: 16,
        },
      },
    },
  },
});
