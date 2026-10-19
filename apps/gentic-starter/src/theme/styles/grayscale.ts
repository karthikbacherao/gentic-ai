import type { StyleSpec } from '../create-style-theme';

/** Monochrome operator look — high legibility, minimal color. */
export const grayscaleStyle: StyleSpec = {
  id: 'grayscale',
  cssVarPrefix: 'grayscale',
  radius: 4,
  headingWeight: 500,
  fontFamily: 'system-ui, -apple-system, sans-serif',
  palette: {
    primary: '#171717',
    primaryDark: '#0a0a0a',
    secondary: '#737373',
    background: '#fafafa',
    paper: '#ffffff',
    text: '#171717',
    textSecondary: '#525252',
    divider: '#d4d4d4',
  },
};
