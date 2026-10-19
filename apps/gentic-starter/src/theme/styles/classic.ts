import type { StyleSpec } from '../create-style-theme';

/** Traditional Material Design — blue and purple, standard elevation. */
export const classicStyle: StyleSpec = {
  id: 'classic',
  cssVarPrefix: 'classic',
  radius: 4,
  headingWeight: 500,
  fontFamily: 'Roboto, Helvetica, Arial, sans-serif',
  palette: {
    primary: '#1976d2',
    primaryDark: '#1565c0',
    secondary: '#9c27b0',
    background: '#fafafa',
    paper: '#ffffff',
    text: '#212121',
    textSecondary: '#757575',
    divider: '#e0e0e0',
  },
};
