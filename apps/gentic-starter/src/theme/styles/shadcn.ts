import type { StyleSpec } from '../create-style-theme';

/** Flat zinc surfaces — shadcn-inspired neutrals with dark primary buttons. */
export const shadcnStyle: StyleSpec = {
  id: 'shadcn',
  cssVarPrefix: 'shadcn',
  radius: 6,
  headingWeight: 600,
  fontFamily: 'Inter, system-ui, sans-serif',
  palette: {
    primary: '#18181b',
    primaryDark: '#09090b',
    secondary: '#71717a',
    background: '#fafafa',
    paper: '#ffffff',
    text: '#18181b',
    textSecondary: '#71717a',
    divider: '#e4e4e7',
  },
};
