'use client';

import * as React from 'react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import type { ThemeOptions } from '@mui/material/styles';
import { inputsCustomizations } from './customizations/inputs';
import { dataDisplayCustomizations } from './customizations/dataDisplay';
import { feedbackCustomizations } from './customizations/feedback';
import { navigationCustomizations } from './customizations/navigation';
import { surfacesCustomizations } from './customizations/surfaces';
import { colorSchemes, typography, shadows, shape } from './themePrimitives';
import { baseTheme } from '../common/baseTheme';
import { grayscaleTheme } from '../grayscale';
import { gradientModernTheme } from '../modern';
import { radixBlackWhiteTheme } from '../common/radix-blackwhite-theme';
import { materialTheme } from './material-theme';
import { shadcnTheme } from './shadcn-theme';
import { dashboardTheme } from '../dashboard';

interface AppThemeProps {
  children: React.ReactNode;
  /**
   * This is for the docs site. You can ignore it or remove it.
   */
  disableCustomTheme?: boolean;
  themeComponents?: ThemeOptions['components'];
  themeId?: string;
  /**
   * Custom theme variables for dynamic theming (brandColors, borderRadius, sizing, etc.)
   */
  customVars?: {
    brandColors?: any; // Will be typed more strictly in theme factories
    borderRadius?: number | string;
    sizing?: 'dense' | 'compact' | 'comfortable';
    [key: string]: any;
  };
}

const themeMap: Record<string, any> = {
  base: baseTheme,
  grayscale: grayscaleTheme,
  gradient: gradientModernTheme,
  radix: radixBlackWhiteTheme,
  material: materialTheme,
  shadcn: shadcnTheme,
  dashboard: dashboardTheme,
};

export default function AppTheme(props: AppThemeProps) {
  const { children, disableCustomTheme, themeComponents, themeId, customVars } = props;
  const theme = React.useMemo(() => {
    if (disableCustomTheme) return {};
    const selectedTheme = themeMap[themeId || 'material'] || materialTheme;
    // If the theme is a function (factory), call it with customVars
    const themeObj = typeof selectedTheme === 'function'
      ? selectedTheme({ customVars })
      : selectedTheme;
    // If themeComponents are provided, merge them in
    if (themeComponents) {
      return { ...themeObj, components: { ...themeObj.components, ...themeComponents } };
    }
    return themeObj;
  }, [disableCustomTheme, themeComponents, themeId, customVars]);
  if (disableCustomTheme) {
    return <React.Fragment>{children}</React.Fragment>;
  }
  return (
    <ThemeProvider theme={theme} disableTransitionOnChange>
      {children}
    </ThemeProvider>
  );
}
