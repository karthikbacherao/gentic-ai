import type { StyleSpec } from '../create-style-theme';

/** Rounded SaaS look — violet primary on neutral surfaces. */
export const modernStyle: StyleSpec = {
  id: 'modern',
  cssVarPrefix: 'modern',
  radius: 12,
  headingWeight: 700,
  fontFamily: '"Plus Jakarta Sans", Inter, system-ui, sans-serif',
  palette: {
    primary: '#7c3aed',
    primaryDark: '#6d28d9',
    secondary: '#14b8a6',
    background: '#fafafa',
    paper: '#ffffff',
    text: '#18181b',
    textSecondary: '#71717a',
    divider: '#e4e4e7',
  },
};
