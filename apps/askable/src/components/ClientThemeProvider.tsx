'use client';

import React from 'react';
import { ThemeProvider } from '@mui/material/styles';
import { CssBaseline } from '@mui/material';
import { askableTheme } from './AskableTheme';

export default function ClientThemeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ThemeProvider theme={askableTheme}>
      <CssBaseline />
      {children}
    </ThemeProvider>
  );
}
