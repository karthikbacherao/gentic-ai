import { AppBarThemeCustomizations } from './common';

export const appBarSizingCustomizations: Record<string, Partial<AppBarThemeCustomizations>> = {
  compact: {
    height: 40,
    padding: '0 8px',
    menuButton: { minWidth: 32, minHeight: 32 },
  },
  dense: {
    height: 48,
    padding: '0 12px',
    menuButton: { minWidth: 36, minHeight: 36 },
  },
  standard: {
    height: 64,
    padding: '0 24px',
    menuButton: { minWidth: 40, minHeight: 40 },
  },
}; 