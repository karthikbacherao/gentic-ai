/* base theme with component customizations */
import { createTheme, alpha } from '@mui/material/styles';
import * as React from 'react';
import { outlinedInputClasses } from '@mui/material/OutlinedInput';
import { svgIconClasses } from '@mui/material/SvgIcon';
import { toggleButtonGroupClasses } from '@mui/material/ToggleButtonGroup';
import { toggleButtonClasses } from '@mui/material/ToggleButton';
import CheckBoxOutlineBlankRoundedIcon from '@mui/icons-material/CheckBoxOutlineBlankRounded';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import RemoveRoundedIcon from '@mui/icons-material/RemoveRounded';
import { paperClasses } from '@mui/material/Paper';
import { menuItemClasses } from '@mui/material/MenuItem';
import { listItemIconClasses } from '@mui/material/ListItemIcon';
import { iconButtonClasses } from '@mui/material/IconButton';
import { checkboxClasses } from '@mui/material/Checkbox';
import { listClasses } from '@mui/material/List';
import { gridClasses } from '@mui/x-data-grid';
import { tablePaginationClasses } from '@mui/material/TablePagination';
import { axisClasses, legendClasses, chartsGridClasses } from '@mui/x-charts';
import { pickersDayClasses, yearCalendarClasses } from '@mui/x-date-pickers';
import { SvgIconProps } from '@mui/material/SvgIcon';
import UnfoldMoreRoundedIcon from '@mui/icons-material/UnfoldMoreRounded';
import { buttonBaseClasses } from '@mui/material/ButtonBase';
import { dividerClasses } from '@mui/material/Divider';
import { tabClasses } from '@mui/material/Tab';
import { typographyClasses } from '@mui/material/Typography';
import { chipClasses } from '@mui/material/Chip';
import { Theme as MuiTheme } from '@mui/material/styles';
declare module '@mui/material/styles' {
  interface Theme {
    sizing: 'dense' | 'compact' | 'comfortable';
  }
  interface ThemeOptions {
    sizing?: 'dense' | 'compact' | 'comfortable';
  }
}

// --- themePrimitives ---
const brand = {
  50: 'hsl(210, 100%, 95%)',
  100: 'hsl(210, 100%, 92%)',
  200: 'hsl(210, 100%, 80%)',
  300: 'hsl(210, 100%, 65%)',
  400: 'hsl(210, 98%, 48%)',
  500: 'hsl(210, 98%, 42%)',
  600: 'hsl(210, 98%, 55%)',
  700: 'hsl(210, 100%, 35%)',
  800: 'hsl(210, 100%, 16%)',
  900: 'hsl(210, 100%, 21%)',
};
const gray = {
  50: 'hsl(220, 35%, 97%)',
  100: 'hsl(220, 30%, 94%)',
  200: 'hsl(220, 20%, 88%)',
  300: 'hsl(220, 20%, 80%)',
  400: 'hsl(220, 20%, 65%)',
  500: 'hsl(220, 20%, 42%)',
  600: 'hsl(220, 20%, 35%)',
  700: 'hsl(220, 20%, 25%)',
  800: 'hsl(220, 30%, 6%)',
  900: 'hsl(220, 35%, 3%)',
};
const green = {
  50: 'hsl(120, 80%, 98%)',
  100: 'hsl(120, 75%, 94%)',
  200: 'hsl(120, 75%, 87%)',
  300: 'hsl(120, 61%, 77%)',
  400: 'hsl(120, 44%, 53%)',
  500: 'hsl(120, 59%, 30%)',
  600: 'hsl(120, 70%, 25%)',
  700: 'hsl(120, 75%, 16%)',
  800: 'hsl(120, 84%, 10%)',
  900: 'hsl(120, 87%, 6%)',
};
const orange = {
  50: 'hsl(45, 100%, 97%)',
  100: 'hsl(45, 92%, 90%)',
  200: 'hsl(45, 94%, 80%)',
  300: 'hsl(45, 90%, 65%)',
  400: 'hsl(45, 90%, 40%)',
  500: 'hsl(45, 90%, 35%)',
  600: 'hsl(45, 91%, 25%)',
  700: 'hsl(45, 94%, 20%)',
  800: 'hsl(45, 95%, 16%)',
  900: 'hsl(45, 93%, 12%)',
};
const red = {
  50: 'hsl(0, 100%, 97%)',
  100: 'hsl(0, 92%, 90%)',
  200: 'hsl(0, 94%, 80%)',
  300: 'hsl(0, 90%, 65%)',
  400: 'hsl(0, 90%, 40%)',
  500: 'hsl(0, 90%, 30%)',
  600: 'hsl(0, 91%, 25%)',
  700: 'hsl(0, 94%, 18%)',
  800: 'hsl(0, 95%, 12%)',
  900: 'hsl(0, 93%, 6%)',
};
const colorSchemes = {
  light: {
    palette: {
      primary: {
        light: brand[200],
        main: brand[400],
        dark: brand[700],
        contrastText: '#ffffff',
      },
      info: {
        light: brand[100],
        main: brand[300],
        dark: brand[600],
        contrastText: '#ffffff',
      },
      warning: {
        light: orange[300],
        main: orange[400],
        dark: orange[800],
        contrastText: '#ffffff',
      },
      error: {
        light: red[300],
        main: red[400],
        dark: red[800],
        contrastText: '#ffffff',
      },
      success: {
        light: green[300],
        main: green[400],
        dark: green[800],
        contrastText: '#ffffff',
      },
      grey: {
        ...gray,
      },
      divider: alpha(gray[300], 0.4),
      background: {
        default: '#ffffff',
        paper: '#fafafa',
      },
      text: {
        primary: '#1a1a1a',
        secondary: '#4a4a4a',
        warning: orange[600],
      },
      action: {
        hover: alpha(gray[200], 0.2),
        selected: `${alpha(gray[200], 0.3)}`,
      },
      baseShadow:
        'hsla(220, 30%, 5%, 0.07) 0px 4px 16px 0px, hsla(220, 25%, 10%, 0.07) 0px 8px 16px -5px',
    },
  },
  dark: {
    palette: {
      primary: {
        contrastText: '#ffffff',
        light: brand[300],
        main: brand[400],
        dark: brand[700],
      },
      info: {
        contrastText: '#ffffff',
        light: brand[500],
        main: brand[700],
        dark: brand[900],
      },
      warning: {
        light: orange[400],
        main: orange[500],
        dark: orange[700],
        contrastText: '#ffffff',
      },
      error: {
        light: red[400],
        main: red[500],
        dark: red[700],
        contrastText: '#ffffff',
      },
      success: {
        light: green[400],
        main: green[500],
        dark: green[700],
        contrastText: '#ffffff',
      },
      grey: {
        ...gray,
      },
      divider: alpha(gray[700], 0.6),
      background: {
        default: '#0a0a0a',
        paper: '#1a1a1a',
      },
      text: {
        primary: '#ffffff',
        secondary: '#e0e0e0',
      },
      action: {
        hover: alpha(gray[600], 0.2),
        selected: alpha(gray[600], 0.3),
      },
      baseShadow:
        'hsla(220, 30%, 5%, 0.7) 0px 4px 16px 0px, hsla(220, 25%, 10%, 0.8) 0px 8px 16px -5px',
    },
  },
};
const typography = {
  fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  h1: {
    fontSize: '3rem',
    fontWeight: 700,
    lineHeight: 1.1,
    letterSpacing: -0.02,
  },
  h2: {
    fontSize: '2.25rem',
    fontWeight: 700,
    lineHeight: 1.2,
    letterSpacing: -0.01,
  },
  h3: {
    fontSize: '1.875rem',
    fontWeight: 600,
    lineHeight: 1.3,
  },
  h4: {
    fontSize: '1.5rem',
    fontWeight: 600,
    lineHeight: 1.4,
  },
  h5: {
    fontSize: '1.25rem',
    fontWeight: 600,
    lineHeight: 1.4,
  },
  h6: {
    fontSize: '1.125rem',
    fontWeight: 600,
    lineHeight: 1.4,
  },
  subtitle1: {
    fontSize: '1.125rem',
    fontWeight: 500,
    lineHeight: 1.5,
  },
  subtitle2: {
    fontSize: '0.875rem',
    fontWeight: 600,
    lineHeight: 1.5,
  },
  body1: {
    fontSize: '0.875rem',
    fontWeight: 400,
    lineHeight: 1.6,
  },
  body2: {
    fontSize: '0.875rem',
    fontWeight: 400,
    lineHeight: 1.6,
  },
  caption: {
    fontSize: '0.75rem',
    fontWeight: 500,
    lineHeight: 1.4,
  },
  button: {
    fontWeight: 600,
    lineHeight: 1.5,
    textTransform: 'none' as const,
  },
};
const shape = {
  borderRadius: 8,
};
const shadows = [
  'none',
  'var(--template-palette-baseShadow)',
  '0px 1px 3px 0px rgba(0,0,0,0.2),0px 1px 1px 0px rgba(0,0,0,0.14),0px 2px 1px -1px rgba(0,0,0,0.12)',
  '0px 1.5px 5px 0px rgba(0,0,0,0.2),0px 2px 2px 0px rgba(0,0,0,0.14),0px 3px 1px -2px rgba(0,0,0,0.12)',
  '0px 3px 6px 0px rgba(0,0,0,0.2),0px 3px 4px 0px rgba(0,0,0,0.14),0px 1px 8px 0px rgba(0,0,0,0.12)',
  '0px 4px 8px 0px rgba(0,0,0,0.2),0px 4px 5px 0px rgba(0,0,0,0.14),0px 1.5px 10px 0px rgba(0,0,0,0.12)',
  '0px 6px 10px 0px rgba(0,0,0,0.2),0px 5px 7px 0px rgba(0,0,0,0.14),0px 2px 12px 0px rgba(0,0,0,0.12)',
  '0px 8px 12px 0px rgba(0,0,0,0.2),0px 6px 8px 0px rgba(0,0,0,0.14),0px 2.5px 14px 0px rgba(0,0,0,0.12)',
  '0px 9px 14px 0px rgba(0,0,0,0.2),0px 7px 9px 0px rgba(0,0,0,0.14),0px 3px 16px 0px rgba(0,0,0,0.12)',
  '0px 10px 16px 0px rgba(0,0,0,0.2),0px 8px 10px 0px rgba(0,0,0,0.14),0px 3.5px 18px 0px rgba(0,0,0,0.12)',
  '0px 11px 18px 0px rgba(0,0,0,0.2),0px 9px 11px 0px rgba(0,0,0,0.14),0px 4px 20px 0px rgba(0,0,0,0.12)',
  '0px 12px 20px 0px rgba(0,0,0,0.2),0px 10px 12px 0px rgba(0,0,0,0.14),0px 4.5px 22px 0px rgba(0,0,0,0.12)',
  '0px 13px 22px 0px rgba(0,0,0,0.2),0px 11px 13px 0px rgba(0,0,0,0.14),0px 5px 24px 0px rgba(0,0,0,0.12)',
  '0px 14px 24px 0px rgba(0,0,0,0.2),0px 12px 14px 0px rgba(0,0,0,0.14),0px 5.5px 26px 0px rgba(0,0,0,0.12)',
  '0px 15px 26px 0px rgba(0,0,0,0.2),0px 13px 15px 0px rgba(0,0,0,0.14),0px 6px 28px 0px rgba(0,0,0,0.12)',
  '0px 16px 28px 0px rgba(0,0,0,0.2),0px 14px 16px 0px rgba(0,0,0,0.14),0px 6.5px 30px 0px rgba(0,0,0,0.12)',
  '0px 17px 30px 0px rgba(0,0,0,0.2),0px 15px 17px 0px rgba(0,0,0,0.14),0px 7px 32px 0px rgba(0,0,0,0.12)',
  '0px 18px 32px 0px rgba(0,0,0,0.2),0px 16px 18px 0px rgba(0,0,0,0.14),0px 7.5px 34px 0px rgba(0,0,0,0.12)',
  '0px 19px 34px 0px rgba(0,0,0,0.2),0px 17px 19px 0px rgba(0,0,0,0.14),0px 8px 36px 0px rgba(0,0,0,0.12)',
  '0px 20px 36px 0px rgba(0,0,0,0.2),0px 18px 20px 0px rgba(0,0,0,0.14),0px 8.5px 38px 0px rgba(0,0,0,0.12)',
  '0px 21px 38px 0px rgba(0,0,0,0.2),0px 19px 21px 0px rgba(0,0,0,0.14),0px 9px 40px 0px rgba(0,0,0,0.12)',
  '0px 22px 40px 0px rgba(0,0,0,0.2),0px 20px 22px 0px rgba(0,0,0,0.14),0px 9.5px 42px 0px rgba(0,0,0,0.12)',
  '0px 23px 42px 0px rgba(0,0,0,0.2),0px 21px 23px 0px rgba(0,0,0,0.14),0px 10px 44px 0px rgba(0,0,0,0.12)',
  '0px 24px 44px 0px rgba(0,0,0,0.2),0px 22px 24px 0px rgba(0,0,0,0.14),0px 10.5px 46px 0px rgba(0,0,0,0.12)',
  '0px 25px 46px 0px rgba(0,0,0,0.2),0px 23px 25px 0px rgba(0,0,0,0.14),0px 11px 48px 0px rgba(0,0,0,0.12)',
];
// --- END themePrimitives ---

// --- All customizations ---
// (inputsCustomizations, dataDisplayCustomizations, feedbackCustomizations, navigationCustomizations, surfacesCustomizations, chartsCustomizations, dataGridCustomizations, treeViewCustomizations, datePickersCustomizations)
// ... FULL OBJECT LITERALS PASTED HERE ...

type BrandColors = {
  primary?: Partial<typeof brand>;
  gray?: Partial<typeof gray>;
  green?: Partial<typeof green>;
  orange?: Partial<typeof orange>;
  red?: Partial<typeof red>;
};

interface CustomVars {
  brandColors?: BrandColors;
  borderRadius?: number | string;
  sizing?: 'dense' | 'compact' | 'comfortable';
  [key: string]: any;
}

function getCustomPalette(
  brandColors: BrandColors | undefined,
  fallbackBrand: typeof brand,
  fallbackGray: typeof gray,
  fallbackGreen: typeof green,
  fallbackOrange: typeof orange,
  fallbackRed: typeof red
) {
  if (!brandColors) return { brand: fallbackBrand, gray: fallbackGray, green: fallbackGreen, orange: fallbackOrange, red: fallbackRed };
  return {
    brand: { ...fallbackBrand, ...(brandColors.primary || {}) },
    gray: { ...fallbackGray, ...(brandColors.gray || {}) },
    green: { ...fallbackGreen, ...(brandColors.green || {}) },
    orange: { ...fallbackOrange, ...(brandColors.orange || {}) },
    red: { ...fallbackRed, ...(brandColors.red || {}) },
  };
}

export function baseTheme({ customVars = { sizing: 'comfortable', borderRadius: 8 } }: { customVars?: CustomVars } = {}) {
  const { brandColors, borderRadius, sizing } = customVars;
  const paletteColors = getCustomPalette(brandColors, brand, gray, green, orange, red);
  const sizingOptions = {
    dense: { spacing: 4, fontSize: 13 },
    compact: { spacing: 6, fontSize: 14 },
    comfortable: { spacing: 8, fontSize: 16 },
  };
  const selectedSizing = sizingOptions[sizing as keyof typeof sizingOptions] || sizingOptions.compact;
  // Ensure shadows is always 25 elements
  const paddedShadows = Array.isArray(shadows)
    ? shadows.length >= 25
      ? shadows.slice(0, 25)
      : [...shadows, ...Array(25 - shadows.length).fill('none')]
    : Array(25).fill('none') as any;
  return createTheme({
    cssVariables: {
      colorSchemeSelector: 'data-mui-color-scheme',
      cssVarPrefix: 'template',
    },
    colorSchemes: {
      light: {
        palette: {
          primary: {
            light: paletteColors.brand[200],
            main: paletteColors.brand[400],
            dark: paletteColors.brand[700],
            contrastText: paletteColors.brand[50],
          },
          info: {
            light: paletteColors.brand[100],
            main: paletteColors.brand[300],
            dark: paletteColors.brand[600],
            contrastText: paletteColors.gray[50],
          },
          warning: {
            light: paletteColors.orange[300],
            main: paletteColors.orange[400],
            dark: paletteColors.orange[800],
          },
          error: {
            light: paletteColors.red[300],
            main: paletteColors.red[400],
            dark: paletteColors.red[800],
          },
          success: {
            light: paletteColors.green[300],
            main: paletteColors.green[400],
            dark: paletteColors.green[800],
          },
          grey: { ...paletteColors.gray },
          divider: alpha(paletteColors.gray[300], 0.4),
          background: {
            default: 'hsl(0, 0%, 99%)',
            paper: 'hsl(220, 35%, 97%)',
          },
          text: {
            primary: paletteColors.gray[800],
            secondary: paletteColors.gray[600],
          },
          action: {
            hover: alpha(paletteColors.gray[200], 0.2),
            selected: `${alpha(paletteColors.gray[200], 0.3)}`,
          },
        },
      },
      dark: {
        palette: {
          primary: {
            contrastText: paletteColors.brand[50],
            light: paletteColors.brand[300],
            main: paletteColors.brand[400],
            dark: paletteColors.brand[700],
          },
          info: {
            contrastText: paletteColors.brand[300],
            light: paletteColors.brand[500],
            main: paletteColors.brand[700],
            dark: paletteColors.brand[900],
          },
          warning: {
            light: paletteColors.orange[400],
            main: paletteColors.orange[500],
            dark: paletteColors.orange[700],
          },
          error: {
            light: paletteColors.red[400],
            main: paletteColors.red[500],
            dark: paletteColors.red[700],
          },
          success: {
            light: paletteColors.green[400],
            main: paletteColors.green[500],
            dark: paletteColors.green[700],
          },
          grey: { ...paletteColors.gray },
          divider: alpha(paletteColors.gray[700], 0.6),
          background: {
            default: paletteColors.gray[900],
            paper: 'hsl(220, 30%, 7%)',
          },
          text: {
            primary: 'hsl(0, 0%, 100%)',
            secondary: paletteColors.gray[400],
          },
          action: {
            hover: alpha(paletteColors.gray[600], 0.2),
            selected: alpha(paletteColors.gray[600], 0.3),
          },
        },
      },
    },
    typography: {
      ...typography,
      fontSize: selectedSizing.fontSize,
    },
    shadows: paddedShadows,
    shape: {
      borderRadius: borderRadius !== undefined ? borderRadius : 8,
    },
    spacing: selectedSizing.spacing,
    sizing: sizing || 'compact',
    components: {
      // ... all component customizations ...
      // --- MuiDataGrid Customization ---
      MuiDataGrid: {
        styleOverrides: {
          root: ({ theme }) => ({
            borderRadius: (theme.vars || theme).shape.borderRadius,
            border: `1px solid ${alpha(paletteColors.gray[300], 0.8)}`,
            fontSize: theme.typography.fontSize,
            padding: theme.sizing === 'dense' ? theme.spacing(0.5) : theme.sizing === 'comfortable' ? theme.spacing(2) : theme.spacing(1),
            '& .MuiDataGrid-cell': {
              padding: theme.sizing === 'dense' ? theme.spacing(0.5) : theme.sizing === 'comfortable' ? theme.spacing(2) : theme.spacing(1),
              fontSize: theme.typography.fontSize,
            },
            '& .MuiDataGrid-columnHeader': {
              padding: theme.sizing === 'dense' ? theme.spacing(0.5) : theme.sizing === 'comfortable' ? theme.spacing(2) : theme.spacing(1),
              fontSize: theme.typography.fontSize,
            },
            // Status indicators in data grid cells
            '& .MuiDataGrid-cell .MuiChip-root': {
              borderRadius: '999px',
              border: `1px solid ${alpha(paletteColors.gray[400], 0.8)}`,
              background: alpha(paletteColors.gray[100], 0.9),
              color: '#1a1a1a',
              fontWeight: 600,
              fontSize: theme.sizing === 'dense' ? '0.7rem' : theme.sizing === 'comfortable' ? '0.9rem' : '0.8rem',
              padding: theme.sizing === 'dense' ? theme.spacing(0.25, 1) : theme.sizing === 'comfortable' ? theme.spacing(0.5, 1.5) : theme.spacing(0.375, 1.25),
            },
            // Percentage displays in data grid
            '& .MuiDataGrid-cell .percentage-display': {
              borderRadius: '999px',
              border: `1px solid ${alpha(paletteColors.brand[400], 0.8)}`,
              background: alpha(paletteColors.brand[100], 0.9),
              color: paletteColors.brand[800],
              fontWeight: 600,
              fontSize: theme.sizing === 'dense' ? '0.7rem' : theme.sizing === 'comfortable' ? '0.9rem' : '0.8rem',
              padding: theme.sizing === 'dense' ? theme.spacing(0.25, 1) : theme.sizing === 'comfortable' ? theme.spacing(0.5, 1.5) : theme.spacing(0.375, 1.25),
            },
            // Online/Offline status indicators
            '& .MuiDataGrid-cell .status-online': {
              borderRadius: '999px',
              border: `1px solid ${alpha(paletteColors.green[400], 0.8)}`,
              background: alpha(paletteColors.green[100], 0.9),
              color: paletteColors.green[800],
              fontWeight: 600,
              fontSize: theme.sizing === 'dense' ? '0.7rem' : theme.sizing === 'comfortable' ? '0.9rem' : '0.8rem',
              padding: theme.sizing === 'dense' ? theme.spacing(0.25, 1) : theme.sizing === 'comfortable' ? theme.spacing(0.5, 1.5) : theme.spacing(0.375, 1.25),
            },
            '& .MuiDataGrid-cell .status-offline': {
              borderRadius: '999px',
              border: `1px solid ${alpha(paletteColors.red[400], 0.8)}`,
              background: alpha(paletteColors.red[100], 0.9),
              color: paletteColors.red[800],
              fontWeight: 600,
              fontSize: theme.sizing === 'dense' ? '0.7rem' : theme.sizing === 'comfortable' ? '0.9rem' : '0.8rem',
              padding: theme.sizing === 'dense' ? theme.spacing(0.25, 1) : theme.sizing === 'comfortable' ? theme.spacing(0.5, 1.5) : theme.spacing(0.375, 1.25),
            },
            ...theme.applyStyles('dark', {
              border: `1px solid ${alpha(paletteColors.gray[700], 0.8)}`,
              '& .MuiDataGrid-cell .MuiChip-root': {
                border: `1px solid ${alpha(paletteColors.gray[500], 0.8)}`,
                background: alpha(paletteColors.gray[700], 0.9),
                color: '#ffffff',
              },
              '& .MuiDataGrid-cell .percentage-display': {
                border: `1px solid ${alpha(paletteColors.brand[300], 0.8)}`,
                background: alpha(paletteColors.brand[800], 0.9),
                color: '#ffffff',
              },
              '& .MuiDataGrid-cell .status-online': {
                border: `1px solid ${alpha(paletteColors.green[300], 0.8)}`,
                background: alpha(paletteColors.green[800], 0.9),
                color: '#ffffff',
              },
              '& .MuiDataGrid-cell .status-offline': {
                border: `1px solid ${alpha(paletteColors.red[300], 0.8)}`,
                background: alpha(paletteColors.red[800], 0.9),
                color: '#ffffff',
              },
            }),
          }),
        },
      },
      // --- MuiChartsAxis Customization ---
      MuiChartsAxis: {
        styleOverrides: {
          root: ({ theme }) => ({
            fontSize: theme.sizing === 'dense' ? '0.65rem' : theme.sizing === 'comfortable' ? '0.85rem' : '0.75rem',
            color: gray[600],
            ...theme.applyStyles('dark', {
              color: gray[400],
            }),
          }),
        },
      },
      // --- MuiChartsTooltip Customization ---
      MuiChartsTooltip: {
        styleOverrides: {
          root: ({ theme }) => ({
            borderRadius: (theme.vars || theme).shape.borderRadius,
            border: `1px solid ${alpha(gray[300], 0.8)}`,
            backgroundColor: gray[900],
            color: 'white',
            fontSize: theme.sizing === 'dense' ? '0.65rem' : theme.sizing === 'comfortable' ? '0.85rem' : '0.75rem',
            fontWeight: 500,
            padding: theme.sizing === 'dense' ? theme.spacing(0.5) : theme.sizing === 'comfortable' ? theme.spacing(2) : theme.spacing(1),
            ...theme.applyStyles('dark', {
              border: `1px solid ${alpha(gray[700], 0.8)}`,
              backgroundColor: gray[900],
              color: 'white',
            }),
          }),
        },
      },
      // --- MuiChartsLegend Customization ---
      MuiChartsLegend: {
        styleOverrides: {
          root: ({ theme }) => ({
            fontSize: theme.sizing === 'dense' ? '0.65rem' : theme.sizing === 'comfortable' ? '0.85rem' : '0.75rem',
            color: gray[600],
            ...theme.applyStyles('dark', {
              color: gray[400],
            }),
          }),
        },
      },
      // --- MuiChartsGrid Customization ---
      MuiChartsGrid: {
        styleOverrides: {
          root: ({ theme }) => ({
            borderRadius: (theme.vars || theme).shape.borderRadius,
            border: `1px solid ${alpha(gray[300], 0.8)}`,
            ...theme.applyStyles('dark', {
              border: `1px solid ${alpha(gray[700], 0.8)}`,
            }),
          }),
        },
      },
      // --- Density-aware List/Menu overrides ---
      MuiListItemButton: {
        styleOverrides: {
          root: ({ theme }) => ({
            minHeight: theme.sizing === 'dense' ? 32 : theme.sizing === 'comfortable' ? 56 : 44,
            paddingLeft: theme.sizing === 'dense' ? theme.spacing(1) : theme.sizing === 'comfortable' ? theme.spacing(3) : theme.spacing(2),
            paddingRight: theme.sizing === 'dense' ? theme.spacing(1) : theme.sizing === 'comfortable' ? theme.spacing(3) : theme.spacing(2),
            borderRadius: 2,
            gap: theme.sizing === 'dense' ? 1 : theme.sizing === 'comfortable' ? 2 : 1.5,
            '&.Mui-selected': {
              backgroundColor: alpha(paletteColors.brand[400], 0.08),
              color: paletteColors.brand[700],
              '&:hover': {
                backgroundColor: alpha(paletteColors.brand[400], 0.12),
              },
              '& .MuiListItemIcon-root': {
                color: paletteColors.brand[600],
              },
            },
            ...theme.applyStyles('dark', {
              '&.Mui-selected': {
                backgroundColor: alpha(paletteColors.brand[300], 0.12),
                color: paletteColors.brand[200],
                '&:hover': {
                  backgroundColor: alpha(paletteColors.brand[300], 0.16),
                },
                '& .MuiListItemIcon-root': {
                  color: paletteColors.brand[300],
                },
              },
            }),
          }),
        },
      },
      MuiListItemText: {
        styleOverrides: {
          primary: ({ theme }) => ({
            fontSize: theme.sizing === 'dense' ? 13 : theme.sizing === 'comfortable' ? 18 : 15,
            fontWeight: 500,
          }),
        },
      },
      MuiListItemIcon: {
        styleOverrides: {
          root: ({ theme }) => ({
            minWidth: 32,
            fontSize: theme.typography.fontSize,
            color: 'inherit',
          }),
        },
      },
      // --- Chip and Status Display Components ---
      MuiChip: {
        defaultProps: {
          size: 'small',
        },
        styleOverrides: {
          root: ({ theme }) => ({
            borderRadius: '999px',
            border: `1px solid ${alpha(paletteColors.gray[400], 0.8)}`,
            background: alpha(paletteColors.gray[100], 0.9),
            color: '#1a1a1a',
            fontWeight: 600,
            fontSize: theme.sizing === 'dense' ? '0.7rem' : theme.sizing === 'comfortable' ? '0.9rem' : '0.8rem',
            padding: theme.sizing === 'dense' ? theme.spacing(0.25, 1) : theme.sizing === 'comfortable' ? theme.spacing(0.5, 1.5) : theme.spacing(0.375, 1.25),
            '&.MuiChip-colorPrimary': {
              border: `1px solid ${alpha(paletteColors.brand[400], 0.8)}`,
              background: alpha(paletteColors.brand[100], 0.9),
              color: paletteColors.brand[800],
            },
            '&.MuiChip-colorSuccess': {
              border: `1px solid ${alpha(paletteColors.green[400], 0.8)}`,
              background: alpha(paletteColors.green[100], 0.9),
              color: paletteColors.green[800],
            },
            '&.MuiChip-colorWarning': {
              border: `1px solid ${alpha(paletteColors.orange[400], 0.8)}`,
              background: alpha(paletteColors.orange[100], 0.9),
              color: paletteColors.orange[800],
            },
            '&.MuiChip-colorError': {
              border: `1px solid ${alpha(paletteColors.red[400], 0.8)}`,
              background: alpha(paletteColors.red[100], 0.9),
              color: paletteColors.red[800],
            },
            '&.MuiChip-colorInfo': {
              border: `1px solid ${alpha(paletteColors.brand[400], 0.8)}`,
              background: alpha(paletteColors.brand[100], 0.9),
              color: paletteColors.brand[800],
            },
            // Compact styling for small chips (used in DataGrid)
            '&.MuiChip-sizeSmall': {
              fontSize: theme.sizing === 'dense' ? '0.7rem' : theme.sizing === 'comfortable' ? '0.85rem' : '0.75rem',
              padding: theme.sizing === 'dense' ? theme.spacing(0, 0.375) : theme.sizing === 'comfortable' ? theme.spacing(0.0625, 0.5) : theme.spacing(0.03125, 0.4375),
              height: theme.sizing === 'dense' ? 18 : theme.sizing === 'comfortable' ? 22 : 20,
              minWidth: theme.sizing === 'dense' ? 32 : theme.sizing === 'comfortable' ? 42 : 37,
            },
            ...theme.applyStyles('dark', {
              border: `1px solid ${alpha(paletteColors.gray[500], 0.8)}`,
              background: alpha(paletteColors.gray[700], 0.9),
              color: '#ffffff',
              '&.MuiChip-colorPrimary': {
                border: `1px solid ${alpha(paletteColors.brand[300], 0.8)}`,
                background: alpha(paletteColors.brand[800], 0.9),
                color: '#ffffff',
              },
              '&.MuiChip-colorSuccess': {
                border: `1px solid ${alpha(paletteColors.green[300], 0.8)}`,
                background: alpha(paletteColors.green[800], 0.9),
                color: '#ffffff',
              },
              '&.MuiChip-colorWarning': {
                border: `1px solid ${alpha(paletteColors.orange[300], 0.8)}`,
                background: alpha(paletteColors.orange[800], 0.9),
                color: '#ffffff',
              },
              '&.MuiChip-colorError': {
                border: `1px solid ${alpha(paletteColors.red[300], 0.8)}`,
                background: alpha(paletteColors.red[800], 0.9),
                color: '#ffffff',
              },
              '&.MuiChip-colorInfo': {
                border: `1px solid ${alpha(paletteColors.brand[300], 0.8)}`,
                background: alpha(paletteColors.brand[800], 0.9),
                color: '#ffffff',
              },
            }),
          }),
        },
      },
      // --- Badge component for status indicators ---
      MuiBadge: {
        styleOverrides: {
          badge: ({ theme }) => ({
            borderRadius: '999px',
            border: `1px solid ${alpha(paletteColors.gray[300], 0.6)}`,
            background: alpha(paletteColors.gray[50], 0.9),
            color: paletteColors.gray[700],
            fontSize: theme.sizing === 'dense' ? '0.6rem' : theme.sizing === 'comfortable' ? '0.8rem' : '0.7rem',
            fontWeight: 500,
            ...theme.applyStyles('dark', {
              border: `1px solid ${alpha(paletteColors.gray[600], 0.6)}`,
              background: alpha(paletteColors.gray[800], 0.9),
              color: paletteColors.gray[300],
            }),
          }),
        },
      },
      // --- Avatar component for status indicators ---
      MuiAvatar: {
        styleOverrides: {
          root: ({ theme }) => ({
            border: `1px solid ${alpha(paletteColors.gray[300], 0.6)}`,
            background: alpha(paletteColors.gray[50], 0.8),
            ...theme.applyStyles('dark', {
              border: `1px solid ${alpha(paletteColors.gray[600], 0.6)}`,
              background: alpha(paletteColors.gray[800], 0.8),
            }),
          }),
        },
      },
    },
  });
}

// For backward compatibility, export a default instance
const baseThemeInstance = baseTheme();
export default baseThemeInstance;
