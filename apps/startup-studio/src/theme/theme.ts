'use client';

import { createTheme } from '@mui/material/styles';

/** Brand accents shared by landing (dark) and dashboard (light). */
export const launchOsColors = {
  slate950: '#020617',
  slate900: '#0f172a',
  slate800: '#1e293b',
  indigo: '#6366f1',
  indigoDark: '#4f46e5',
  indigoLight: '#818cf8',
  violet: '#8b5cf6',
  violetDark: '#7c3aed',
  violetLight: '#a78bfa',
  glow: 'rgba(99, 102, 241, 0.45)',
  gradient: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 55%, #22d3ee 100%)',
  softGradient:
    'radial-gradient(ellipse 80% 50% at 50% -20%, rgba(99, 102, 241, 0.28), transparent 55%), radial-gradient(ellipse 60% 40% at 90% 10%, rgba(139, 92, 246, 0.18), transparent 50%)',
  primarySoft: 'rgba(99, 102, 241, 0.12)',
  primarySoftStrong: 'rgba(99, 102, 241, 0.2)',
} as const;

/** Landing / marketing — dark conversion theme. */
export const launchOsTheme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: launchOsColors.indigoLight,
      light: '#a5b4fc',
      dark: launchOsColors.indigo,
      contrastText: '#ffffff',
    },
    secondary: {
      main: launchOsColors.violetLight,
      light: '#c4b5fd',
      dark: launchOsColors.violet,
    },
    background: {
      default: launchOsColors.slate950,
      paper: launchOsColors.slate900,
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
          backgroundColor: launchOsColors.slate950,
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

/**
 * Dashboard / login — gentic-studio light chrome with LaunchOS indigo/violet.
 * Nested under the dark root theme so landing stays dark and studio surfaces stay readable.
 */
export const launchOsDashboardTheme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: launchOsColors.indigo,
      light: launchOsColors.indigoLight,
      dark: launchOsColors.indigoDark,
      contrastText: '#ffffff',
    },
    secondary: {
      main: launchOsColors.violet,
      light: launchOsColors.violetLight,
      dark: launchOsColors.violetDark,
      contrastText: '#ffffff',
    },
    background: {
      default: '#e8eaed',
      paper: '#ffffff',
    },
    text: {
      primary: '#0f172a',
      secondary: '#475569',
    },
    divider: 'rgba(15, 23, 42, 0.12)',
    success: { main: '#059669' },
    warning: { main: '#d97706' },
    error: { main: '#dc2626' },
  },
  typography: {
    fontFamily: 'var(--font-dm-sans), "DM Sans", system-ui, sans-serif',
    h1: {
      fontFamily: 'var(--font-sora), Sora, sans-serif',
      fontWeight: 650,
      letterSpacing: '-0.03em',
    },
    h2: {
      fontFamily: 'var(--font-sora), Sora, sans-serif',
      fontWeight: 600,
      letterSpacing: '-0.02em',
    },
    h3: {
      fontFamily: 'var(--font-sora), Sora, sans-serif',
      fontWeight: 600,
    },
    h4: {
      fontFamily: 'var(--font-sora), Sora, sans-serif',
      fontWeight: 600,
    },
    h5: {
      fontFamily: 'var(--font-sora), Sora, sans-serif',
      fontWeight: 600,
    },
    h6: {
      fontFamily: 'var(--font-sora), Sora, sans-serif',
      fontWeight: 600,
    },
    button: {
      textTransform: 'none',
      fontWeight: 600,
    },
  },
  shape: { borderRadius: 10 },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 600,
        },
      },
    },
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: '#e8eaed',
          color: '#0f172a',
        },
      },
    },
  },
});
