'use client';

import type { ReactNode } from 'react';
import { AppRouterCacheProvider } from '@mui/material-nextjs/v15-appRouter';
import CssBaseline from '@mui/material/CssBaseline';
import { createTheme, ThemeProvider } from '@mui/material/styles';

/** Local theme so `agent-mem` stays decoupled from app-specific `settings/config` in `@repo/themes`. */
const dashboardTheme = createTheme({
  palette: { mode: 'light' },
});

export default function MuiAppShell(props: { children: ReactNode }) {
  return (
    <AppRouterCacheProvider options={{ enableCssLayer: true }}>
      <ThemeProvider theme={dashboardTheme}>
        <CssBaseline />
        {props.children}
      </ThemeProvider>
    </AppRouterCacheProvider>
  );
}
