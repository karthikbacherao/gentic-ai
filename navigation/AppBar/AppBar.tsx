import React from 'react';
import { AppBar as MuiAppBar, AppBarProps as MuiAppBarProps } from '@mui/material';
import { Box, Typography } from '@mui/material';
import { useColorScheme, useTheme } from '@mui/material/styles';
import { useSizing } from './sizing';
import { getCustomizations, AppBarThemeKey, AppBarColorScheme, AppBarSizing } from './customizations/common';

export interface AppBarProps extends Omit<MuiAppBarProps, 'variant'> {
  /**
   * The variant of the app bar (functional, not theme or size)
   * @default 'default'
   */
  variant?: 'default' | 'withSearch' | 'withNav';
}

export const AppBar: React.FC<AppBarProps> = (props) => {
  const {
    variant = 'default',
    children,
    ...muiAppBarProps
  } = props;

  // Theme mode (light/dark)
  const { mode = 'light' } = useColorScheme();
  const colorScheme: AppBarColorScheme = mode === 'dark' ? 'dark' : 'light';
  // Sizing (from context)
  const { sizing } = useSizing();
  // ThemeKey (from MUI theme, fallback to 'simple')
  // In the future, you can read themeKey from theme if you add it to your MUI theme object
  const themeKey: AppBarThemeKey = 'simple';

  // Get customizations in one line
  const customizations = getCustomizations(themeKey, colorScheme, sizing);

  return (
    <MuiAppBar
      position="static"
      sx={{
        background: customizations.background,
        boxShadow: customizations.boxShadow,
        color: customizations.color,
        height: customizations.height,
        padding: customizations.padding,
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
      {...muiAppBarProps}
    >
      {/* Left: Logo or nav */}
      <Box sx={{ display: 'flex', alignItems: 'center' }}>
        {/* ... logo, nav, etc. ... */}
        <Typography variant="h6" sx={{ color: customizations.color }}>
          AppBar
        </Typography>
        {variant === 'withSearch' && (
          <Box sx={{ ml: 2 }}>
            {/* Search bar here */}
            <input type="text" placeholder="Search..." style={{ height: 32, borderRadius: 4, border: '1px solid #ccc', padding: '0 8px' }} />
          </Box>
        )}
      </Box>
      {/* Right: Menu, user, etc. */}
      <Box sx={{ display: 'flex', alignItems: 'center' }}>
        {/* ... menu, user, etc. ... */}
        {children}
      </Box>
    </MuiAppBar>
  );
};

export default AppBar; 