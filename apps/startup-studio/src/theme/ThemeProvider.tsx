'use client';

import * as React from 'react';
import { ThemeProvider as MuiThemeProvider } from '@mui/material/styles';
import { launchOsTheme } from './theme';

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <MuiThemeProvider theme={launchOsTheme} disableTransitionOnChange>
      {children}
    </MuiThemeProvider>
  );
}
