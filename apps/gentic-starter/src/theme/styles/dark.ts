import type { StyleSpec } from '../create-style-theme';

/** Dedicated dark theme — selected when color mode is dark. */
export const darkStyle: StyleSpec = {
  id: 'dark',
  cssVarPrefix: 'dark',
  radius: 8,
  headingWeight: 600,
  fontFamily: 'Inter, system-ui, sans-serif',
  palette: {
    primary: '#60a5fa',
    primaryDark: '#3b82f6',
    secondary: '#94a3b8',
    background: '#0b1120',
    paper: '#151b28',
    text: '#f1f5f9',
    textSecondary: '#94a3b8',
    divider: '#1e293b',
  },
};
