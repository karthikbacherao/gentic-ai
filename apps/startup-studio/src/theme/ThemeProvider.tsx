'use client';

import * as React from 'react';
import { ThemeProvider as MuiThemeProvider, type Theme } from '@mui/material/styles';
import { launchOsDashboardTheme, launchOsTheme } from './theme';

export function ThemeProvider({
  children,
  theme = launchOsTheme,
}: {
  children: React.ReactNode;
  theme?: Theme;
}) {
  return (
    <MuiThemeProvider theme={theme} disableTransitionOnChange>
      {children}
    </MuiThemeProvider>
  );
}

/** Light studio chrome for /login and authenticated dashboard routes. */
export function DashboardThemeProvider({ children }: { children: React.ReactNode }) {
  return <ThemeProvider theme={launchOsDashboardTheme}>{children}</ThemeProvider>;
}
