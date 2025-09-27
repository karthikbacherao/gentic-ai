'use client';
// MODULE AUGMENTATION REQUIRED: See baseTheme.charts.d.ts for MUI X Charts and DataGrid theme support
import '@mui/x-data-grid/themeAugmentation';
import '@mui/x-charts/themeAugmentation';
import '@mui/x-tree-view/themeAugmentation';
import '@mui/x-date-pickers/themeAugmentation';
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
import type { Shadows } from '@mui/material/styles';

// Theme augmentation for sizing
declare module '@mui/material/styles' {
  interface Theme {
    sizing: 'dense' | 'compact' | 'comfortable';
  }
  interface ThemeOptions {
    sizing?: 'dense' | 'compact' | 'comfortable';
  }
}

// --- Dashboard Theme Primitives ---
const primary = {
  50: '#eff6ff',
  100: '#dbeafe',
  200: '#bfdbfe',
  300: '#93c5fd',
  400: '#60a5fa',
  500: '#3b82f6',
  600: '#2563eb',
  700: '#1d4ed8',
  800: '#1e40af',
  900: '#1e3a8a',
};

const secondary = {
  50: '#f8fafc',
  100: '#f1f5f9',
  200: '#e2e8f0',
  300: '#cbd5e1',
  400: '#94a3b8',
  500: '#64748b',
  600: '#475569',
  700: '#334155',
  800: '#1e293b',
  900: '#0f172a',
};

const error = {
  50: '#fef2f2',
  100: '#fee2e2',
  200: '#fecaca',
  300: '#fca5a5',
  400: '#f87171',
  500: '#ef4444',
  600: '#dc2626',
  700: '#b91c1c',
  800: '#991b1b',
  900: '#7f1d1d',
};

const warning = {
  50: '#fffbeb',
  100: '#fef3c7',
  200: '#fde68a',
  300: '#fcd34d',
  400: '#fbbf24',
  500: '#f59e0b',
  600: '#d97706',
  700: '#b45309',
  800: '#92400e',
  900: '#78350f',
};

const info = {
  50: '#eff6ff',
  100: '#dbeafe',
  200: '#bfdbfe',
  300: '#93c5fd',
  400: '#60a5fa',
  500: '#3b82f6',
  600: '#2563eb',
  700: '#1d4ed8',
  800: '#1e40af',
  900: '#1e3a8a',
};

const success = {
  50: '#f0fdf4',
  100: '#dcfce7',
  200: '#bbf7d0',
  300: '#86efac',
  400: '#4ade80',
  500: '#22c55e',
  600: '#16a34a',
  700: '#15803d',
  800: '#166534',
  900: '#14532d',
};

const grey = {
  50: '#f8fafc',
  100: '#f1f5f9',
  200: '#e2e8f0',
  300: '#cbd5e1',
  400: '#94a3b8',
  500: '#64748b',
  600: '#475569',
  700: '#334155',
  800: '#1e293b',
  900: '#0f172a',
};

// Typography configuration
const typography = {
  fontFamily: 'Roboto, "Helvetica Neue", Arial, sans-serif',
  h1: {
    fontSize: '2.5rem',
    fontWeight: 700,
    lineHeight: 1.2,
    letterSpacing: '-0.02em',
  },
  h2: {
    fontSize: '2rem',
    fontWeight: 600,
    lineHeight: 1.3,
    letterSpacing: '-0.01em',
  },
  h3: {
    fontSize: '1.75rem',
    fontWeight: 600,
    lineHeight: 1.4,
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
    fontSize: '1rem',
    fontWeight: 500,
    lineHeight: 1.5,
  },
  subtitle2: {
    fontSize: '0.875rem',
    fontWeight: 500,
    lineHeight: 1.5,
  },
  body1: {
    fontSize: '0.875rem',
    fontWeight: 400,
    lineHeight: 1.6,
  },
  body2: {
    fontSize: '0.8125rem',
    fontWeight: 400,
    lineHeight: 1.6,
  },
  button: {
    fontSize: '0.875rem',
    fontWeight: 600,
    lineHeight: 1.5,
    textTransform: 'none' as const,
  },
  caption: {
    fontSize: '0.75rem',
    fontWeight: 500,
    lineHeight: 1.4,
  },
  overline: {
    fontSize: '0.75rem',
    fontWeight: 600,
    lineHeight: 1.4,
    textTransform: 'uppercase' as const,
    letterSpacing: '0.1em',
  },
};

// Shape configuration
const shape = {
  borderRadius: 8,
};

// Custom shadows for dashboard
const shadows: Shadows = [
  'none',
  '0px 1px 2px 0px rgba(0, 0, 0, 0.05)',
  '0px 1px 3px 0px rgba(0, 0, 0, 0.1), 0px 1px 2px 0px rgba(0, 0, 0, 0.06)',
  '0px 4px 6px -1px rgba(0, 0, 0, 0.1), 0px 2px 4px -1px rgba(0, 0, 0, 0.06)',
  '0px 10px 15px -3px rgba(0, 0, 0, 0.1), 0px 4px 6px -2px rgba(0, 0, 0, 0.05)',
  '0px 20px 25px -5px rgba(0, 0, 0, 0.1), 0px 10px 10px -5px rgba(0, 0, 0, 0.04)',
  '0px 25px 50px -12px rgba(0, 0, 0, 0.25)',
  '0px 25px 50px -12px rgba(0, 0, 0, 0.25)',
  '0px 25px 50px -12px rgba(0, 0, 0, 0.25)',
  '0px 25px 50px -12px rgba(0, 0, 0, 0.25)',
  '0px 25px 50px -12px rgba(0, 0, 0, 0.25)',
  '0px 25px 50px -12px rgba(0, 0, 0, 0.25)',
  '0px 25px 50px -12px rgba(0, 0, 0, 0.25)',
  '0px 25px 50px -12px rgba(0, 0, 0, 0.25)',
  '0px 25px 50px -12px rgba(0, 0, 0, 0.25)',
  '0px 25px 50px -12px rgba(0, 0, 0, 0.25)',
  '0px 25px 50px -12px rgba(0, 0, 0, 0.25)',
  '0px 25px 50px -12px rgba(0, 0, 0, 0.25)',
  '0px 25px 50px -12px rgba(0, 0, 0, 0.25)',
  '0px 25px 50px -12px rgba(0, 0, 0, 0.25)',
  '0px 25px 50px -12px rgba(0, 0, 0, 0.25)',
  '0px 25px 50px -12px rgba(0, 0, 0, 0.25)',
  '0px 25px 50px -12px rgba(0, 0, 0, 0.25)',
  '0px 25px 50px -12px rgba(0, 0, 0, 0.25)',
  '0px 25px 50px -12px rgba(0, 0, 0, 0.25)',
];

// Custom variables interface
interface CustomVars {
  sizing?: 'dense' | 'compact' | 'comfortable';
  borderRadius?: number;
  [key: string]: any;
}

// Dashboard theme function
export function dashboardTheme({ customVars = { sizing: 'comfortable', borderRadius: 8 } }: { customVars?: CustomVars } = {}) {
  const { sizing, borderRadius } = customVars;
  
  // Sizing configurations
  const sizingOptions = {
    dense: { spacing: 4, fontSize: 13 },
    compact: { spacing: 6, fontSize: 14 },
    comfortable: { spacing: 8, fontSize: 16 },
  };
  
  const selectedSizing = sizingOptions[sizing as keyof typeof sizingOptions] || sizingOptions.comfortable;

  return createTheme({
    cssVariables: {
      colorSchemeSelector: 'data-mui-color-scheme',
      cssVarPrefix: 'dashboard',
    },
    colorSchemes: {
      light: {
        palette: {
          primary: {
            light: primary[200],
            main: primary[600],
            dark: primary[800],
            contrastText: '#ffffff',
          },
          secondary: {
            light: secondary[200],
            main: secondary[600],
            dark: secondary[800],
            contrastText: '#ffffff',
          },
          error: {
            light: error[200],
            main: error[500],
            dark: error[700],
            contrastText: '#ffffff',
          },
          warning: {
            light: warning[200],
            main: warning[500],
            dark: warning[700],
            contrastText: '#ffffff',
          },
          info: {
            light: info[200],
            main: info[500],
            dark: info[700],
            contrastText: '#ffffff',
          },
          success: {
            light: success[200],
            main: success[500],
            dark: success[700],
            contrastText: '#ffffff',
          },
          grey: { ...grey },
          divider: alpha(grey[300], 0.4),
          background: {
            default: '#f8fafc',
            paper: '#ffffff',
          },
          text: {
            primary: grey[900],
            secondary: grey[600],
            disabled: grey[400],
          },
          action: {
            hover: alpha(grey[200], 0.2),
            selected: alpha(grey[200], 0.3),
            disabled: alpha(grey[300], 0.5),
          },
        },
      },
      dark: {
        palette: {
          primary: {
            light: primary[300],
            main: primary[500],
            dark: primary[700],
            contrastText: '#ffffff',
          },
          secondary: {
            light: secondary[300],
            main: secondary[500],
            dark: secondary[700],
            contrastText: '#ffffff',
          },
          error: {
            light: error[300],
            main: error[500],
            dark: error[700],
            contrastText: '#ffffff',
          },
          warning: {
            light: warning[300],
            main: warning[500],
            dark: warning[700],
            contrastText: '#ffffff',
          },
          info: {
            light: info[300],
            main: info[500],
            dark: info[700],
            contrastText: '#ffffff',
          },
          success: {
            light: success[300],
            main: success[500],
            dark: success[700],
            contrastText: '#ffffff',
          },
          grey: { ...grey },
          divider: alpha(grey[700], 0.6),
          background: {
            default: grey[900],
            paper: grey[800],
          },
          text: {
            primary: '#ffffff',
            secondary: grey[300],
            disabled: grey[500],
          },
          action: {
            hover: alpha(grey[600], 0.2),
            selected: alpha(grey[600], 0.3),
            disabled: alpha(grey[500], 0.5),
          },
        },
      },
    },
    typography: {
      ...typography,
      fontSize: selectedSizing.fontSize,
    },
    shape: {
      borderRadius: borderRadius !== undefined ? borderRadius : 8,
    },
    spacing: selectedSizing.spacing,
    shadows,
    sizing: sizing || 'comfortable',
    components: {
      // MuiButton customizations
      MuiButton: {
        defaultProps: {
          disableElevation: true,
        },
        styleOverrides: {
          root: ({ theme }) => ({
            borderRadius: theme.shape.borderRadius,
            textTransform: 'none',
            fontWeight: 600,
            fontSize: theme.sizing === 'dense' ? '0.75rem' : theme.sizing === 'comfortable' ? '0.875rem' : '0.8125rem',
            padding: theme.sizing === 'dense' 
              ? theme.spacing(0.75, 1.5) 
              : theme.sizing === 'comfortable' 
                ? theme.spacing(1, 2) 
                : theme.spacing(0.875, 1.75),
            minHeight: theme.sizing === 'dense' ? 32 : theme.sizing === 'comfortable' ? 44 : 38,
            '&:hover': {
              transform: 'translateY(-1px)',
              transition: 'transform 0.2s ease-in-out',
            },
          }),
          containedPrimary: ({ theme }) => ({
            backgroundColor: theme.palette.primary.main,
            color: theme.palette.primary.contrastText,
            '&:hover': {
              backgroundColor: theme.palette.primary.dark,
              boxShadow: theme.shadows[4],
            },
            '&:active': {
              backgroundColor: theme.palette.primary.dark,
              transform: 'translateY(0)',
            },
            '&.Mui-disabled': {
              backgroundColor: alpha(theme.palette.primary.main, 0.3),
              color: alpha(theme.palette.primary.contrastText, 0.5),
            },
          }),
          containedSecondary: ({ theme }) => ({
            backgroundColor: theme.palette.secondary.main,
            color: theme.palette.secondary.contrastText,
            '&:hover': {
              backgroundColor: theme.palette.secondary.dark,
              boxShadow: theme.shadows[4],
            },
            '&:active': {
              backgroundColor: theme.palette.secondary.dark,
              transform: 'translateY(0)',
            },
            '&.Mui-disabled': {
              backgroundColor: alpha(theme.palette.secondary.main, 0.3),
              color: alpha(theme.palette.secondary.contrastText, 0.5),
            },
          }),
          outlinedPrimary: ({ theme }) => ({
            borderColor: theme.palette.primary.main,
            color: theme.palette.primary.main,
            '&:hover': {
              backgroundColor: alpha(theme.palette.primary.main, 0.08),
              borderColor: theme.palette.primary.dark,
              color: theme.palette.primary.dark,
            },
            '&:active': {
              backgroundColor: alpha(theme.palette.primary.main, 0.12),
              transform: 'translateY(0)',
            },
            '&.Mui-disabled': {
              borderColor: alpha(theme.palette.primary.main, 0.3),
              color: alpha(theme.palette.primary.main, 0.5),
            },
          }),
          textPrimary: ({ theme }) => ({
            color: theme.palette.primary.main,
            '&:hover': {
              backgroundColor: alpha(theme.palette.primary.main, 0.08),
            },
            '&:active': {
              backgroundColor: alpha(theme.palette.primary.main, 0.12),
            },
            '&.Mui-disabled': {
              color: alpha(theme.palette.primary.main, 0.5),
            },
          }),
        },
      },

      // MuiCard customizations
      MuiCard: {
        styleOverrides: {
          root: ({ theme }) => ({
            backgroundColor: theme.palette.background.paper,
            borderRadius: theme.shape.borderRadius,
            boxShadow: theme.shadows[1],
            border: `1px solid ${alpha(theme.palette.divider, 0.1)}`,
            '&:hover': {
              boxShadow: theme.shadows[4],
              transition: 'box-shadow 0.3s ease-in-out',
            },
          }),
        },
      },

      MuiCardHeader: {
        styleOverrides: {
          root: ({ theme }) => ({
            padding: theme.sizing === 'dense' 
              ? theme.spacing(1.5) 
              : theme.sizing === 'comfortable' 
                ? theme.spacing(2.5) 
                : theme.spacing(2),
          }),
          title: ({ theme }) => ({
            fontSize: theme.sizing === 'dense' ? '1.125rem' : theme.sizing === 'comfortable' ? '1.25rem' : '1.1875rem',
            fontWeight: 600,
            color: theme.palette.text.primary,
          }),
          subheader: ({ theme }) => ({
            fontSize: theme.sizing === 'dense' ? '0.8125rem' : theme.sizing === 'comfortable' ? '0.875rem' : '0.84375rem',
            color: theme.palette.text.secondary,
          }),
        },
      },

      MuiCardContent: {
        styleOverrides: {
          root: ({ theme }) => ({
            padding: theme.sizing === 'dense' 
              ? theme.spacing(1.5) 
              : theme.sizing === 'comfortable' 
                ? theme.spacing(2.5) 
                : theme.spacing(2),
            '&:last-child': {
              paddingBottom: theme.sizing === 'dense' 
                ? theme.spacing(1.5) 
                : theme.sizing === 'comfortable' 
                  ? theme.spacing(2.5) 
                  : theme.spacing(2),
            },
          }),
        },
      },

      // MuiTextField and MuiOutlinedInput customizations
      MuiTextField: {
        defaultProps: {
          variant: 'outlined',
        },
      },

      MuiOutlinedInput: {
        styleOverrides: {
          root: ({ theme }) => ({
            borderRadius: theme.shape.borderRadius,
            fontSize: theme.sizing === 'dense' ? '0.8125rem' : theme.sizing === 'comfortable' ? '0.875rem' : '0.84375rem',
            '&:hover .MuiOutlinedInput-notchedOutline': {
              borderColor: theme.palette.primary.main,
            },
            '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
              borderColor: theme.palette.primary.main,
              borderWidth: 2,
            },
            '&.Mui-error .MuiOutlinedInput-notchedOutline': {
              borderColor: theme.palette.error.main,
            },
          }),
          notchedOutline: ({ theme }) => ({
            borderColor: alpha(theme.palette.divider, 0.8),
          }),
        },
      },

      // MuiLink customizations
      MuiLink: {
        defaultProps: {
          underline: 'hover',
        },
        styleOverrides: {
          root: ({ theme }) => ({
            color: theme.palette.primary.main,
            textDecoration: 'none',
            '&:hover': {
              color: theme.palette.primary.dark,
              textDecoration: 'underline',
            },
          }),
        },
      },

      // MuiAppBar customizations
      MuiAppBar: {
        styleOverrides: {
          root: ({ theme }) => ({
            backgroundColor: theme.palette.background.paper,
            color: theme.palette.text.primary,
            boxShadow: theme.shadows[1],
            borderBottom: `1px solid ${theme.palette.divider}`,
          }),
        },
      },

      // MuiDrawer customizations
      MuiDrawer: {
        styleOverrides: {
          paper: ({ theme }) => ({
            backgroundColor: theme.palette.background.paper,
            borderRight: `1px solid ${theme.palette.divider}`,
            width: theme.sizing === 'dense' ? 240 : theme.sizing === 'comfortable' ? 280 : 260,
          }),
        },
      },

      // MuiChip customizations
      MuiChip: {
        defaultProps: {
          size: 'small',
        },
        styleOverrides: {
          root: ({ theme }) => ({
            borderRadius: '999px',
            fontSize: theme.sizing === 'dense' ? '0.6875rem' : theme.sizing === 'comfortable' ? '0.75rem' : '0.71875rem',
            fontWeight: 500,
            height: theme.sizing === 'dense' ? 20 : theme.sizing === 'comfortable' ? 24 : 22,
            '&.MuiChip-colorPrimary': {
              backgroundColor: alpha(theme.palette.primary.main, 0.1),
              color: theme.palette.primary.main,
              '&:hover': {
                backgroundColor: alpha(theme.palette.primary.main, 0.2),
              },
            },
            '&.MuiChip-colorSecondary': {
              backgroundColor: alpha(theme.palette.secondary.main, 0.1),
              color: theme.palette.secondary.main,
              '&:hover': {
                backgroundColor: alpha(theme.palette.secondary.main, 0.2),
              },
            },
            '&.MuiChip-colorSuccess': {
              backgroundColor: alpha(theme.palette.success.main, 0.1),
              color: theme.palette.success.main,
              '&:hover': {
                backgroundColor: alpha(theme.palette.success.main, 0.2),
              },
            },
            '&.MuiChip-colorWarning': {
              backgroundColor: alpha(theme.palette.warning.main, 0.1),
              color: theme.palette.warning.main,
              '&:hover': {
                backgroundColor: alpha(theme.palette.warning.main, 0.2),
              },
            },
            '&.MuiChip-colorError': {
              backgroundColor: alpha(theme.palette.error.main, 0.1),
              color: theme.palette.error.main,
              '&:hover': {
                backgroundColor: alpha(theme.palette.error.main, 0.2),
              },
            },
            '&.MuiChip-colorInfo': {
              backgroundColor: alpha(theme.palette.info.main, 0.1),
              color: theme.palette.info.main,
              '&:hover': {
                backgroundColor: alpha(theme.palette.info.main, 0.2),
              },
            },
          }),
        },
      },

      // MuiTabs customizations
      MuiTabs: {
        styleOverrides: {
          indicator: ({ theme }) => ({
            backgroundColor: theme.palette.primary.main,
            height: 3,
          }),
        },
      },

      MuiTab: {
        styleOverrides: {
          root: ({ theme }) => ({
            textTransform: 'none',
            fontWeight: 500,
            fontSize: theme.sizing === 'dense' ? '0.8125rem' : theme.sizing === 'comfortable' ? '0.875rem' : '0.84375rem',
            minHeight: theme.sizing === 'dense' ? 40 : theme.sizing === 'comfortable' ? 48 : 44,
            '&.Mui-selected': {
              color: theme.palette.primary.main,
              fontWeight: 600,
            },
          }),
        },
      },

      // MuiTable customizations
      MuiTableHead: {
        styleOverrides: {
          root: ({ theme }) => ({
            backgroundColor: alpha(theme.palette.grey[100], 0.5),
            '& .MuiTableCell-root': {
              fontWeight: 600,
              color: theme.palette.text.primary,
              borderBottom: `2px solid ${theme.palette.divider}`,
            },
          }),
        },
      },

      MuiTableCell: {
        styleOverrides: {
          root: ({ theme }) => ({
            borderBottom: `1px solid ${theme.palette.divider}`,
            padding: theme.sizing === 'dense' 
              ? theme.spacing(0.75, 1) 
              : theme.sizing === 'comfortable' 
                ? theme.spacing(1.5, 2) 
                : theme.spacing(1.125, 1.5),
            fontSize: theme.sizing === 'dense' ? '0.75rem' : theme.sizing === 'comfortable' ? '0.875rem' : '0.8125rem',
          }),
        },
      },

      MuiTableRow: {
        styleOverrides: {
          root: ({ theme }) => ({
            '&:hover': {
              backgroundColor: alpha(theme.palette.action.hover, 0.5),
            },
            '&.Mui-selected': {
              backgroundColor: alpha(theme.palette.primary.main, 0.08),
              '&:hover': {
                backgroundColor: alpha(theme.palette.primary.main, 0.12),
              },
            },
          }),
        },
      },

      // MuiDialog customizations
      MuiDialog: {
        styleOverrides: {
          paper: ({ theme }) => ({
            borderRadius: theme.shape.borderRadius,
            boxShadow: theme.shadows[8],
          }),
        },
      },

      MuiDialogTitle: {
        styleOverrides: {
          root: ({ theme }) => ({
            fontSize: theme.sizing === 'dense' ? '1.125rem' : theme.sizing === 'comfortable' ? '1.25rem' : '1.1875rem',
            fontWeight: 600,
            color: theme.palette.text.primary,
          }),
        },
      },

      MuiDialogContent: {
        styleOverrides: {
          root: ({ theme }) => ({
            padding: theme.sizing === 'dense' 
              ? theme.spacing(1.5) 
              : theme.sizing === 'comfortable' 
                ? theme.spacing(2.5) 
                : theme.spacing(2),
          }),
        },
      },

      // MuiTooltip customizations
      MuiTooltip: {
        styleOverrides: {
          tooltip: ({ theme }) => ({
            backgroundColor: theme.palette.grey[900],
            color: '#ffffff',
            borderRadius: theme.shape.borderRadius,
            fontSize: theme.sizing === 'dense' ? '0.6875rem' : theme.sizing === 'comfortable' ? '0.75rem' : '0.71875rem',
            padding: theme.sizing === 'dense' 
              ? theme.spacing(0.5, 0.75) 
              : theme.sizing === 'comfortable' 
                ? theme.spacing(0.75, 1) 
                : theme.spacing(0.625, 0.875),
          }),
          arrow: ({ theme }) => ({
            color: theme.palette.grey[900],
          }),
        },
      },

      // MuiPagination customizations
      MuiPaginationItem: {
        styleOverrides: {
          root: ({ theme }) => ({
            borderRadius: theme.shape.borderRadius,
            '&.Mui-selected': {
              backgroundColor: theme.palette.primary.main,
              color: theme.palette.primary.contrastText,
              '&:hover': {
                backgroundColor: theme.palette.primary.dark,
              },
            },
          }),
        },
      },

      // MuiDataGrid customizations
      MuiDataGrid: {
        styleOverrides: {
          root: ({ theme }) => ({
            borderRadius: theme.shape.borderRadius,
            border: `1px solid ${theme.palette.divider}`,
            fontSize: theme.sizing === 'dense' ? '0.75rem' : theme.sizing === 'comfortable' ? '0.875rem' : '0.8125rem',
            '& .MuiDataGrid-cell': {
              borderBottom: `1px solid ${alpha(theme.palette.divider, 0.5)}`,
              padding: theme.sizing === 'dense' 
                ? theme.spacing(0.5, 1) 
                : theme.sizing === 'comfortable' 
                  ? theme.spacing(1, 1.5) 
                  : theme.spacing(0.75, 1.25),
            },
            '& .MuiDataGrid-columnHeader': {
              backgroundColor: alpha(theme.palette.grey[100], 0.5),
              borderBottom: `2px solid ${theme.palette.divider}`,
              fontWeight: 600,
              padding: theme.sizing === 'dense' 
                ? theme.spacing(0.5, 1) 
                : theme.sizing === 'comfortable' 
                  ? theme.spacing(1, 1.5) 
                  : theme.spacing(0.75, 1.25),
            },
            '& .MuiDataGrid-row': {
              '&:hover': {
                backgroundColor: alpha(theme.palette.action.hover, 0.5),
              },
              '&.Mui-selected': {
                backgroundColor: alpha(theme.palette.primary.main, 0.08),
                '&:hover': {
                  backgroundColor: alpha(theme.palette.primary.main, 0.12),
                },
              },
            },
          }),
        },
      },

      // MuiCharts customizations
      MuiChartsAxis: {
        styleOverrides: {
          root: ({ theme }) => ({
            fontSize: theme.sizing === 'dense' ? '0.6875rem' : theme.sizing === 'comfortable' ? '0.75rem' : '0.71875rem',
            color: theme.palette.text.secondary,
          }),
        },
      },

      MuiChartsTooltip: {
        styleOverrides: {
          root: ({ theme }) => ({
            backgroundColor: theme.palette.grey[900],
            color: '#ffffff',
            borderRadius: theme.shape.borderRadius,
            fontSize: theme.sizing === 'dense' ? '0.6875rem' : theme.sizing === 'comfortable' ? '0.75rem' : '0.71875rem',
            padding: theme.sizing === 'dense' 
              ? theme.spacing(0.5, 0.75) 
              : theme.sizing === 'comfortable' 
                ? theme.spacing(0.75, 1) 
                : theme.spacing(0.625, 0.875),
            border: `1px solid ${theme.palette.divider}`,
          }),
        },
      },

      MuiChartsLegend: {
        styleOverrides: {
          root: ({ theme }) => ({
            fontSize: theme.sizing === 'dense' ? '0.6875rem' : theme.sizing === 'comfortable' ? '0.75rem' : '0.71875rem',
            color: theme.palette.text.secondary,
          }),
        },
      },

      // Additional component customizations
      MuiIconButton: {
        styleOverrides: {
          root: ({ theme }) => ({
            borderRadius: theme.shape.borderRadius,
            '&:hover': {
              backgroundColor: alpha(theme.palette.action.hover, 0.5),
            },
          }),
        },
      },

      MuiCheckbox: {
        styleOverrides: {
          root: ({ theme }) => ({
            color: theme.palette.text.secondary,
            '&.Mui-checked': {
              color: theme.palette.primary.main,
            },
            '&.Mui-disabled': {
              color: alpha(theme.palette.text.secondary, 0.5),
            },
          }),
        },
      },

      MuiSwitch: {
        styleOverrides: {
          root: ({ theme }) => ({
            '& .MuiSwitch-switchBase.Mui-checked': {
              color: theme.palette.primary.main,
            },
            '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': {
              backgroundColor: theme.palette.primary.main,
            },
          }),
        },
      },

      MuiSelect: {
        styleOverrides: {
          root: ({ theme }) => ({
            borderRadius: theme.shape.borderRadius,
          }),
        },
      },

      MuiMenuItem: {
        styleOverrides: {
          root: ({ theme }) => ({
            fontSize: theme.sizing === 'dense' ? '0.8125rem' : theme.sizing === 'comfortable' ? '0.875rem' : '0.84375rem',
            '&:hover': {
              backgroundColor: alpha(theme.palette.action.hover, 0.5),
            },
            '&.Mui-selected': {
              backgroundColor: alpha(theme.palette.primary.main, 0.08),
              '&:hover': {
                backgroundColor: alpha(theme.palette.primary.main, 0.12),
              },
            },
          }),
        },
      },

      MuiPaper: {
        styleOverrides: {
          root: ({ theme }) => ({
            borderRadius: theme.shape.borderRadius,
            boxShadow: theme.shadows[1],
          }),
        },
      },

      MuiDivider: {
        styleOverrides: {
          root: ({ theme }) => ({
            borderColor: theme.palette.divider,
          }),
        },
      },

      MuiList: {
        styleOverrides: {
          root: ({ theme }) => ({
            padding: theme.sizing === 'dense' 
              ? theme.spacing(0.5) 
              : theme.sizing === 'comfortable' 
                ? theme.spacing(1) 
                : theme.spacing(0.75),
          }),
        },
      },

      MuiListItem: {
        styleOverrides: {
          root: ({ theme }) => ({
            borderRadius: theme.shape.borderRadius,
            marginBottom: theme.sizing === 'dense' 
              ? theme.spacing(0.25) 
              : theme.sizing === 'comfortable' 
                ? theme.spacing(0.5) 
                : theme.spacing(0.375),
          }),
        },
      },

      MuiListItemButton: {
        styleOverrides: {
          root: ({ theme }) => ({
            borderRadius: theme.shape.borderRadius,
            '&:hover': {
              backgroundColor: alpha(theme.palette.action.hover, 0.5),
            },
            '&.Mui-selected': {
              backgroundColor: alpha(theme.palette.primary.main, 0.08),
              '&:hover': {
                backgroundColor: alpha(theme.palette.primary.main, 0.12),
              },
            },
          }),
        },
      },

      MuiListItemText: {
        styleOverrides: {
          primary: ({ theme }) => ({
            fontSize: theme.sizing === 'dense' ? '0.8125rem' : theme.sizing === 'comfortable' ? '0.875rem' : '0.84375rem',
            fontWeight: 500,
          }),
          secondary: ({ theme }) => ({
            fontSize: theme.sizing === 'dense' ? '0.75rem' : theme.sizing === 'comfortable' ? '0.8125rem' : '0.78125rem',
            color: theme.palette.text.secondary,
          }),
        },
      },

      MuiListItemIcon: {
        styleOverrides: {
          root: ({ theme }) => ({
            minWidth: theme.sizing === 'dense' ? 32 : theme.sizing === 'comfortable' ? 40 : 36,
            color: theme.palette.text.secondary,
          }),
        },
      },

      MuiBadge: {
        styleOverrides: {
          badge: ({ theme }) => ({
            fontSize: theme.sizing === 'dense' ? '0.625rem' : theme.sizing === 'comfortable' ? '0.6875rem' : '0.65625rem',
            fontWeight: 600,
            minWidth: theme.sizing === 'dense' ? 16 : theme.sizing === 'comfortable' ? 20 : 18,
            height: theme.sizing === 'dense' ? 16 : theme.sizing === 'comfortable' ? 20 : 18,
          }),
        },
      },

      MuiAvatar: {
        styleOverrides: {
          root: ({ theme }) => ({
            border: `2px solid ${theme.palette.background.paper}`,
            boxShadow: theme.shadows[1],
          }),
        },
      },

      MuiAlert: {
        styleOverrides: {
          root: ({ theme }) => ({
            borderRadius: theme.shape.borderRadius,
            fontSize: theme.sizing === 'dense' ? '0.8125rem' : theme.sizing === 'comfortable' ? '0.875rem' : '0.84375rem',
          }),
        },
      },

      MuiSnackbar: {
        styleOverrides: {
          root: ({ theme }) => ({
            '& .MuiSnackbarContent-root': {
              borderRadius: theme.shape.borderRadius,
            },
          }),
        },
      },

      MuiLinearProgress: {
        styleOverrides: {
          root: ({ theme }) => ({
            borderRadius: theme.shape.borderRadius,
            backgroundColor: alpha(theme.palette.primary.main, 0.1),
          }),
          bar: ({ theme }) => ({
            borderRadius: theme.shape.borderRadius,
          }),
        },
      },

      MuiCircularProgress: {
        styleOverrides: {
          root: ({ theme }) => ({
            color: theme.palette.primary.main,
          }),
        },
      },

      MuiSkeleton: {
        styleOverrides: {
          root: ({ theme }) => ({
            borderRadius: theme.shape.borderRadius,
            backgroundColor: alpha(theme.palette.grey[300], 0.5),
          }),
        },
      },

      MuiAccordion: {
        styleOverrides: {
          root: ({ theme }) => ({
            borderRadius: theme.shape.borderRadius,
            '&:before': {
              display: 'none',
            },
          }),
        },
      },

      MuiAccordionSummary: {
        styleOverrides: {
          root: ({ theme }) => ({
            borderRadius: theme.shape.borderRadius,
            '&.Mui-expanded': {
              minHeight: theme.sizing === 'dense' ? 40 : theme.sizing === 'comfortable' ? 48 : 44,
            },
          }),
        },
      },

      MuiAccordionDetails: {
        styleOverrides: {
          root: ({ theme }) => ({
            padding: theme.sizing === 'dense' 
              ? theme.spacing(1, 1.5) 
              : theme.sizing === 'comfortable' 
                ? theme.spacing(2, 2.5) 
                : theme.spacing(1.5, 2),
          }),
        },
      },

      MuiBreadcrumbs: {
        styleOverrides: {
          root: ({ theme }) => ({
            fontSize: theme.sizing === 'dense' ? '0.75rem' : theme.sizing === 'comfortable' ? '0.875rem' : '0.8125rem',
          }),
        },
      },

      MuiStepper: {
        styleOverrides: {
          root: ({ theme }) => ({
            '& .MuiStepLabel-root .MuiStepLabel-label': {
              fontSize: theme.sizing === 'dense' ? '0.8125rem' : theme.sizing === 'comfortable' ? '0.875rem' : '0.84375rem',
            },
          }),
        },
      },

      MuiStepLabel: {
        styleOverrides: {
          root: ({ theme }) => ({
            '&.Mui-active': {
              color: theme.palette.primary.main,
            },
            '&.Mui-completed': {
              color: theme.palette.success.main,
            },
          }),
        },
      },

      MuiStepIcon: {
        styleOverrides: {
          root: ({ theme }) => ({
            '&.Mui-active': {
              color: theme.palette.primary.main,
            },
            '&.Mui-completed': {
              color: theme.palette.success.main,
            },
          }),
        },
      },
    },
  });
}

// Export default instance
const dashboardThemeInstance = dashboardTheme();
export default dashboardThemeInstance; 