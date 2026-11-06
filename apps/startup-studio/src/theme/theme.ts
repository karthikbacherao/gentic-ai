'use client';

import { createTheme } from '@mui/material/styles';

/** LaunchOS dark conversion theme — slate-950 + indigo/violet accents. */
export const launchOsTheme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: '#818cf8',
      light: '#a5b4fc',
      dark: '#6366f1',
      contrastText: '#ffffff',
    },
    secondary: {
      main: '#a78bfa',
      light: '#c4b5fd',
      dark: '#8b5cf6',
    },
    background: {
      default: '#020617',
      paper: '#0f172a',
    },
    text: {
      primary: '#f8fafc',
      secondary: '#94a3b8',
    },
    divider: 'rgba(148, 163, 184, 0.16)',
    success: { main: '#34d399' },
    warning: { main: '#fbbf24' },
    error: { main: '#f87171' },
  },
  typography: {
    fontFamily: 'var(--font-dm-sans), "DM Sans", sans-serif',
    h1: {
      fontFamily: 'var(--font-sora), Sora, sans-serif',
      fontWeight: 650,
      letterSpacing: '-0.04em',
      lineHeight: 1.05,
    },
    h2: {
      fontFamily: 'var(--font-sora), Sora, sans-serif',
      fontWeight: 600,
      letterSpacing: '-0.03em',
      lineHeight: 1.15,
    },
    h3: {
      fontFamily: 'var(--font-sora), Sora, sans-serif',
      fontWeight: 600,
      letterSpacing: '-0.02em',
    },
    button: {
      fontFamily: 'var(--font-dm-sans), "DM Sans", sans-serif',
      textTransform: 'none',
      fontWeight: 600,
    },
  },
  shape: { borderRadius: 12 },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: '#020617',
          color: '#f8fafc',
          minHeight: '100vh',
        },
        '::selection': {
          backgroundColor: 'rgba(129, 140, 248, 0.35)',
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 999,
          paddingInline: 20,
          paddingBlock: 10,
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          backgroundImage: 'none',
          border: '1px solid rgba(148, 163, 184, 0.18)',
          backgroundColor: '#0b1224',
        },
      },
    },
  },
});

export const launchOsColors = {
  slate950: '#020617',
  slate900: '#0f172a',
  slate800: '#1e293b',
  indigo: '#6366f1',
  violet: '#8b5cf6',
  glow: 'rgba(99, 102, 241, 0.45)',
  gradient: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 55%, #22d3ee 100%)',
  softGradient:
    'radial-gradient(ellipse 80% 50% at 50% -20%, rgba(99, 102, 241, 0.28), transparent 55%), radial-gradient(ellipse 60% 40% at 90% 10%, rgba(139, 92, 246, 0.18), transparent 50%)',
} as const;
