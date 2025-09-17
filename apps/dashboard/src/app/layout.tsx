'use client';
import * as React from 'react';
import { AppRouterCacheProvider } from '@mui/material-nextjs/v15-appRouter';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import InitColorSchemeScript from '@mui/material/InitColorSchemeScript';
import { grayscaleTheme } from '@repo/themes';
import { baseTheme } from '@repo/themes';
import { gradientModernTheme } from '@repo/themes';
import ThemeSelector from '@/components/ModeSwitch';
import { AppTheme } from '@repo/themes';
import { AuthProvider } from '@/contexts/AuthContext';

export default function RootLayout(props: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <InitColorSchemeScript attribute="class" />
        <AppRouterCacheProvider options={{ enableCssLayer: true }}>
          <ThemeProvider theme={baseTheme}>
            {/* CssBaseline kickstart an elegant, consistent, and simple baseline to build upon. */}
            {<CssBaseline /> as any}
            <AuthProvider>
              {props.children}
            </AuthProvider>
          </ThemeProvider>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}