import type { StyleSpec } from '../create-style-theme';

/** Structured analytics look — blue accent on cool gray surfaces. */
export const dashboardStyle: StyleSpec = {
  id: 'dashboard',
  cssVarPrefix: 'dashboard',
  radius: 8,
  headingWeight: 600,
  fontFamily: 'Inter, system-ui, sans-serif',
  palette: {
    primary: '#2563eb',
    primaryDark: '#1d4ed8',
    secondary: '#6366f1',
    background: '#f1f5f9',
    paper: '#ffffff',
    text: '#0f172a',
    textSecondary: '#64748b',
    divider: '#e2e8f0',
  },
};
