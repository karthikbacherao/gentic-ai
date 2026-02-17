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

// --- themePrimitives for Gradient Modern ---
const gradient = {
  main: 'linear-gradient(to right, #90caf9, #aed581)',
  hover: 'linear-gradient(to right, #90caf9, #aed581)',
  paper: 'rgba(255,255,255,0.85)',
  dark: 'linear-gradient(to right, #90caf9, #aed581)',
};
const gray = {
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
const warning = {
  50: '#e3f2fd',
  100: '#bbdefb',
  200: '#90caf9',
  300: '#64b5f6',
  400: '#42a5f5',
  500: '#2196f3',
  600: '#1e88e5',
  700: '#1976d2',
  800: '#1565c0',
  900: '#0d47a1',
};
const green = {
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
const red = {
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

const typography = {
  fontFamily: 'Inter, sans-serif',
  h1: { fontSize: '3rem', fontWeight: 700, lineHeight: 1.2, letterSpacing: -0.5 },
  h2: { fontSize: '2.25rem', fontWeight: 700, lineHeight: 1.2 },
  h3: { fontSize: '1.875rem', lineHeight: 1.2 },
  h4: { fontSize: '1.5rem', fontWeight: 700, lineHeight: 1.5 },
  h5: { fontSize: '1.25rem', fontWeight: 700 },
  h6: { fontSize: '1.125rem', fontWeight: 700 },
  subtitle1: { fontSize: '1.125rem' },
  subtitle2: { fontSize: '0.875rem', fontWeight: 500 },
  body1: { fontSize: '0.95rem' },
  body2: { fontSize: '0.85rem', fontWeight: 400 },
  caption: { fontSize: '0.75rem', fontWeight: 400 },
};
const shape = { borderRadius: 18 };
const shadows: Shadows = [
  'none',
  '0 2px 8px 0 rgba(144,202,249,0.15)',
  '0 2px 8px 0 rgba(144,202,249,0.10)',
  '0 2px 8px 0 rgba(144,202,249,0.10)',
  '0 2px 8px 0 rgba(144,202,249,0.10)',
  '0 2px 8px 0 rgba(144,202,249,0.10)',
  '0 2px 8px 0 rgba(144,202,249,0.10)',
  '0 2px 8px 0 rgba(144,202,249,0.10)',
  '0 2px 8px 0 rgba(144,202,249,0.10)',
  '0 2px 8px 0 rgba(144,202,249,0.10)',
  '0 2px 8px 0 rgba(144,202,249,0.10)',
  '0 2px 8px 0 rgba(144,202,249,0.10)',
  '0 2px 8px 0 rgba(144,202,249,0.10)',
  '0 2px 8px 0 rgba(144,202,249,0.10)',
  '0 2px 8px 0 rgba(144,202,249,0.10)',
  '0 2px 8px 0 rgba(144,202,249,0.10)',
  '0 2px 8px 0 rgba(144,202,249,0.10)',
  '0 2px 8px 0 rgba(144,202,249,0.10)',
  '0 2px 8px 0 rgba(144,202,249,0.10)',
  '0 2px 8px 0 rgba(144,202,249,0.10)',
  '0 2px 8px 0 rgba(144,202,249,0.10)',
  '0 2px 8px 0 rgba(144,202,249,0.10)',
  '0 2px 8px 0 rgba(144,202,249,0.10)',
  '0 2px 8px 0 rgba(144,202,249,0.10)',
  '0 2px 8px 0 rgba(144,202,249,0.10)'
];

// --- Comprehensive component customizations for Gradient Modern ---
export const gradientModernTheme = createTheme({
  cssVariables: {
    colorSchemeSelector: 'data-mui-color-scheme',
    cssVarPrefix: 'gradient-modern',
  },
  palette: {
    mode: 'light',
    primary: { main: '#90caf9', contrastText: '#fff' },
    secondary: { main: '#aed581', contrastText: '#fff' },
    info: { main: '#90caf9', contrastText: '#fff' },
    warning: { main: warning[300], light: warning[100], dark: warning[700], contrastText: '#fff' },
    error: { main: red[400], contrastText: '#fff' },
    success: { main: green[400], contrastText: '#fff' },
    grey: { ...gray },
    divider: alpha('#90caf9', 0.4),
    background: {
      default: '#fff',
      paper: gradient.paper,
    },
    text: {
      primary: gray[900],
      secondary: gray[600],
    },
    action: {
      hover: alpha('#90caf9', 0.08),
      selected: alpha('#90caf9', 0.16),
    },
  },
  typography,
  shape,
  shadows,
  components: {
    // --- Inputs Customizations ---
    MuiButtonBase: {
      defaultProps: {
        disableTouchRipple: true,
        disableRipple: true,
      },
      styleOverrides: {
        root: {
          boxSizing: 'border-box',
          transition: 'all 100ms ease-in',
          '&:focus-visible': {
            outline: `3px solid ${alpha('#90caf9', 0.5)}`,
            outlineOffset: '2px',
          },
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          boxShadow: '0 2px 8px 0 rgba(144,202,249,0.15)',
          borderRadius: '2rem',
          textTransform: 'none',
          fontWeight: 600,
          background: gradient.main,
          color: '#fff',
          transition: 'background 0.3s',
          '&:hover': {
            background: gradient.hover,
            color: '#fff',
          },
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          borderRadius: '50%',
          background: gradient.paper,
          color: '#90caf9',
          boxShadow: '0 2px 8px 0 rgba(144,202,249,0.10)',
          '&:hover': {
            background: gradient.hover,
            color: '#fff',
          },
        },
      },
    },
    MuiToggleButtonGroup: {
      styleOverrides: {
        root: {
          borderRadius: '2rem',
          boxShadow: '0 2px 8px 0 rgba(144,202,249,0.10)',
        },
      },
    },
    MuiToggleButton: {
      styleOverrides: {
        root: {
          borderRadius: '2rem',
          fontWeight: 600,
          color: '#90caf9',
          '&.Mui-selected': {
            background: gradient.main,
            color: '#fff',
          },
        },
      },
    },
    MuiCheckbox: {
      defaultProps: {
        disableRipple: true,
        icon: React.createElement(CheckBoxOutlineBlankRoundedIcon, { sx: { color: 'hsla(210, 0%, 0%, 0.0)' } }),
        checkedIcon: React.createElement(CheckRoundedIcon, { sx: { height: 14, width: 14, color: '#90caf9' } }),
        indeterminateIcon: React.createElement(RemoveRoundedIcon, { sx: { height: 14, width: 14, color: '#90caf9' } }),
      },
      styleOverrides: {
        root: {
          borderRadius: '0.5rem',
          border: '1.5px solid #90caf9',
          background: gradient.paper,
          '&.Mui-checked': {
            color: '#90caf9',
            background: gradient.main,
          },
        },
      },
    },
    MuiInputBase: {
      styleOverrides: {
        root: {
          border: 'none',
          background: gradient.paper,
          borderRadius: '1rem',
        },
        input: {
          '&::placeholder': {
            opacity: 0.7,
            color: gray[500],
          },
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        input: {
          padding: 0,
        },
        root: {
          padding: '8px 12px',
          color: gray[900],
          borderRadius: '1rem',
          border: `1.5px solid #90caf9`,
          background: gradient.paper,
          transition: 'border 120ms ease-in',
          '&:hover': {
            borderColor: '#90caf9',
          },
        },
        notchedOutline: {
          border: 'none',
        },
      },
    },
    MuiInputAdornment: {
      styleOverrides: {
        root: {
          color: gray[400],
        },
      },
    },
    MuiFormLabel: {
      styleOverrides: {
        root: {
          fontWeight: 600,
          color: '#90caf9',
          marginBottom: 8,
        },
      },
    },
    // --- Data Display ---
    MuiList: {
      styleOverrides: {
        root: {
          padding: '8px',
          background: gradient.paper,
          borderRadius: '1rem',
        },
      },
    },
    MuiListItem: {
      styleOverrides: {
        root: {
          borderRadius: '1rem',
          color: gray[900],
          '&.Mui-selected': {
            background: gradient.main,
            color: '#fff',
          },
        },
      },
    },
    MuiListItemText: {
      styleOverrides: {
        primary: {
          fontWeight: 600,
        },
        secondary: {
          fontWeight: 400,
        },
      },
    },
    MuiListSubheader: {
      styleOverrides: {
        root: {
          background: 'transparent',
          color: '#90caf9',
          fontWeight: 700,
        },
      },
    },
    MuiListItemIcon: {
      styleOverrides: {
        root: {
          minWidth: 0,
          color: '#90caf9',
        },
      },
    },
    MuiChip: {
      defaultProps: {
        size: 'small',
      },
      styleOverrides: {
        root: {
          border: '1.5px solid #90caf9',
          borderRadius: '999px',
          background: gradient.paper,
          color: '#90caf9',
          fontWeight: 700,
        },
      },
    },
    MuiTablePagination: {
      styleOverrides: {
        actions: {
          display: 'flex',
          gap: 8,
          marginRight: 6,
        },
      },
    },
    MuiIcon: {
      defaultProps: {
        fontSize: 'small',
      },
      styleOverrides: {
        root: {
          color: '#90caf9',
        },
      },
    },
    // --- Feedback ---
    MuiAlert: {
      styleOverrides: {
        root: {
          borderRadius: '1rem',
          background: '#bbdefb',
          color: gray[900],
          border: `1.5px solid #64b5f6`,
          '& .MuiAlert-icon': {
            color: '#42a5f5',
          },
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        root: {
          '& .MuiDialog-paper': {
            borderRadius: '1.5rem',
            border: '1.5px solid #90caf9',
            background: gradient.paper,
          },
        },
      },
    },
    MuiLinearProgress: {
      styleOverrides: {
        root: {
          height: 8,
          borderRadius: 8,
          background: gradient.paper,
        },
      },
    },
    // --- Navigation ---
    MuiMenuItem: {
      styleOverrides: {
        root: {
          borderRadius: '1rem',
          color: gray[900],
          '&.Mui-selected': {
            background: gradient.main,
            color: '#fff',
          },
        },
      },
    },
    MuiMenu: {
      styleOverrides: {
        paper: {
          borderRadius: '1rem',
          background: gradient.paper,
        },
      },
    },
    MuiSelect: {
      defaultProps: {
        // Cast props to avoid React 18 vs 19 Key type conflict in consuming apps
        IconComponent: (props) =>
          React.createElement(UnfoldMoreRoundedIcon, { fontSize: 'small', ...props } as any),
      },
      styleOverrides: {
        root: {
          borderRadius: '1rem',
          border: '1.5px solid #90caf9',
          background: gradient.paper,
        },
        select: {
          display: 'flex',
          alignItems: 'center',
        },
      },
    },
    MuiLink: {
      defaultProps: {
        underline: 'none',
      },
      styleOverrides: {
        root: {
          color: '#90caf9',
          fontWeight: 600,
          textDecoration: 'none',
          '&:hover': {
            textDecoration: 'underline',
          },
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          background: gradient.paper,
        },
      },
    },
    MuiPaginationItem: {
      styleOverrides: {
        root: {
          borderRadius: '1rem',
          border: '1.5px solid #90caf9',
        },
      },
    },
    MuiTabs: {
      styleOverrides: {
        root: {
          borderBottom: `1.5px solid #90caf9`,
        },
        indicator: {
          height: 3,
          background: '#90caf9',
        },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 600,
          borderRadius: '1rem',
          color: gray[900],
          '&.Mui-selected': {
            background: gradient.main,
            color: '#fff',
          },
        },
      },
    },
    MuiStepConnector: {
      styleOverrides: {
        line: {
          borderColor: '#90caf9',
        },
      },
    },
    MuiStepIcon: {
      styleOverrides: {
        root: {
          '&.Mui-completed, &.Mui-active': {
            color: '#90caf9',
          },
          '&.Mui-error': {
            color: red[500],
          },
        },
      },
    },
    MuiStepLabel: {
      styleOverrides: {
        root: {
          '&.Mui-completed, &.Mui-active': {
            color: '#90caf9',
          },
          '&.Mui-error': {
            color: red[500],
          },
        },
      },
    },
    // --- Surfaces ---
    MuiAccordion: {
      styleOverrides: {
        root: {
          borderRadius: '1rem',
          border: '1.5px solid #90caf9',
          background: gradient.paper,
        },
      },
    },
    MuiAccordionSummary: {
      styleOverrides: {
        root: {
          borderRadius: '1rem',
          background: gradient.paper,
        },
      },
    },
    MuiAccordionDetails: {
      styleOverrides: {
        root: {
          borderTop: '1.5px solid #90caf9',
          background: gradient.paper,
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          borderRadius: '1rem',
          border: '1.5px solid #90caf9',
          background: gradient.paper,
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: '1.5rem',
          border: '1.5px solid #90caf9',
          background: gradient.paper,
        },
      },
    },
    MuiCardContent: {
      styleOverrides: {
        root: {
          padding: '24px',
        },
      },
    },
    MuiCardHeader: {
      styleOverrides: {
        root: {
          paddingBottom: '16px',
          borderBottom: '1.5px solid #90caf9',
        },
      },
    },
    MuiCardActions: {
      styleOverrides: {
        root: {
          paddingTop: '16px',
          borderTop: '1.5px solid #90caf9',
        },
      },
    },
    // --- Charts ---
    MuiChartsAxis: {
      styleOverrides: {
        root: {
          fontSize: '0.85rem',
          color: '#90caf9',
        },
      },
    },
    MuiChartsTooltip: {
      styleOverrides: {
        root: {
          borderRadius: '1rem',
          border: '1.5px solid #90caf9',
          background: gradient.paper,
          color: '#90caf9',
          fontSize: '0.85rem',
          fontWeight: 600,
        },
      },
    },
    MuiChartsLegend: {
      styleOverrides: {
        root: {
          fontSize: '0.85rem',
          color: '#90caf9',
        },
      },
    },
    MuiChartsGrid: {
      styleOverrides: {
        root: {
          borderRadius: '1rem',
          border: '1.5px solid #90caf9',
        },
      },
    },
    // --- DataGrid ---
    MuiDataGrid: {
      styleOverrides: {
        root: {
          borderRadius: '1rem',
          border: '1.5px solid #90caf9',
          background: gradient.paper,
        },
      },
    },
    // --- TreeView ---
    MuiTreeItem: {
      styleOverrides: {
        root: {
          borderRadius: '1rem',
          border: '1.5px solid #90caf9',
          background: gradient.paper,
        },
      },
    },
    // --- DatePickers ---
    MuiPickerPopper: {
      styleOverrides: {
        root: {
          borderRadius: '1rem',
          border: '1.5px solid #90caf9',
          background: gradient.paper,
        },
      },
    },
    MuiPickersArrowSwitcher: {
      styleOverrides: {
        root: {
          borderRadius: '1rem',
          border: '1.5px solid #90caf9',
          background: gradient.paper,
        },
      },
    },
    MuiPickersCalendarHeader: {
      styleOverrides: {
        root: {
          borderBottom: '1.5px solid #90caf9',
          background: gradient.paper,
        },
      },
    },
    MuiMonthCalendar: {
      styleOverrides: {
        root: {
          borderRadius: '1rem',
          border: '1.5px solid #90caf9',
          background: gradient.paper,
        },
      },
    },
    MuiYearCalendar: {
      styleOverrides: {
        root: {
          borderRadius: '1rem',
          border: '1.5px solid #90caf9',
          background: gradient.paper,
        },
      },
    },
    MuiPickersDay: {
      styleOverrides: {
        root: {
          borderRadius: '1rem',
          border: '1.5px solid #90caf9',
          background: gradient.paper,
          '&:hover': {
            background: gradient.hover,
          },
        },
      },
    },
  },
});

export default gradientModernTheme;