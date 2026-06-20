import { createTheme, alpha } from '@mui/material/styles';
import { outlinedInputClasses } from '@mui/material/OutlinedInput';
import { inputLabelClasses } from '@mui/material/InputLabel';

const shadcnGray = {
  50: '#f8f9fa',
  100: '#f1f3f5',
  200: '#e9ecef',
  300: '#dee2e6',
  400: '#ced4da',
  500: '#adb5bd',
  600: '#868e96',
  700: '#495057',
  800: '#343a40',
  900: '#212529',
};

const shadcnDarkGray = {
  50: '#18181b',
  100: '#27272a',
  200: '#3f3f46',
  300: '#52525b',
  400: '#71717a',
  500: '#a1a1aa',
  600: '#d4d4d8',
  700: '#e4e4e7',
  800: '#f4f4f5',
  900: '#fafafa',
};

const colorSchemes = {
  light: {
    palette: {
      primary: { main: '#11181c', contrastText: '#fff' },
      secondary: { main: '#7f5af0', contrastText: '#fff' },
      background: { default: shadcnGray[50], paper: '#fff' },
      text: { primary: shadcnGray[900], secondary: shadcnGray[600] },
      divider: shadcnGray[200],
      grey: { ...shadcnGray },
    },
  },
  dark: {
    palette: {
      primary: { main: '#fff', contrastText: '#18181b' },
      secondary: { main: '#7f5af0', contrastText: '#fff' },
      background: { default: shadcnDarkGray[50], paper: shadcnDarkGray[100] },
      text: { primary: shadcnDarkGray[900], secondary: shadcnDarkGray[500] },
      divider: shadcnDarkGray[300],
      grey: { ...shadcnDarkGray },
    },
  },
};

const shadcnTheme = createTheme({
  cssVariables: {
    colorSchemeSelector: 'data-mui-color-scheme',
    cssVarPrefix: 'shadcn',
  },
  colorSchemes,
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
    fontWeightRegular: 500,
    fontWeightMedium: 600,
    fontWeightBold: 700,
    h1: { fontWeight: 700, fontSize: '2.25rem' },
    h2: { fontWeight: 700, fontSize: '1.75rem' },
    h3: { fontWeight: 600, fontSize: '1.5rem' },
    h4: { fontWeight: 600, fontSize: '1.25rem' },
    h5: { fontWeight: 600, fontSize: '1.1rem' },
    h6: { fontWeight: 600, fontSize: '1rem' },
    body1: { fontWeight: 500, fontSize: '1rem' },
    body2: { fontWeight: 500, fontSize: '0.95rem' },
    button: { fontWeight: 600, textTransform: 'none' },
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          fontWeight: 600,
          fontSize: '0.95rem',
          padding: '0.5rem 1.25rem',
          boxShadow: 'none',
          border: `1px solid ${shadcnGray[200]}`,
          background: '#fff',
          color: shadcnGray[900],
          transition: 'background 0.2s, border 0.2s',
          '&:hover': {
            background: shadcnGray[100],
            borderColor: shadcnGray[300],
          },
          '&:focus-visible': {
            outline: `2px solid #7f5af0`,
            outlineOffset: 2,
          },
          '&.Mui-disabled': {
            background: shadcnGray[100],
            color: shadcnGray[400],
            borderColor: shadcnGray[200],
          },
        },
        containedPrimary: {
          background: '#000',
          color: '#fff',
          border: '1px solid #000',
          '&:hover': {
            background: '#222',
            borderColor: '#222',
          },
        },
      },
      defaultProps: {
        disableElevation: true,
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          color: shadcnGray[700],
          background: 'transparent',
          border: `1px solid transparent`,
          transition: 'background 0.2s, border 0.2s',
          '&:hover': {
            background: shadcnGray[100],
            borderColor: shadcnGray[200],
          },
          '&:focus-visible': {
            outline: `2px solid #7f5af0`,
            outlineOffset: 2,
          },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          boxShadow: '0 2px 8px 0 rgba(16, 24, 40, 0.04)',
          border: `1px solid ${shadcnGray[300]}`,
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          boxShadow: '0 2px 8px 0 rgba(16, 24, 40, 0.04)',
          border: `2px solid ${shadcnGray[300]}`,
        },
      },
    },
    MuiTextField: {
      defaultProps: {
        variant: 'outlined',
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: ({ theme }) => ({
          borderRadius: 8,
          padding: '8px 12px',
          fontSize: '0.95rem',
          lineHeight: 1.5,
          color: (theme.vars || theme).palette.text.primary,
          backgroundColor: (theme.vars || theme).palette.background.paper,
          border: '1px solid',
          borderColor: (theme.vars || theme).palette.divider,
          transition: 'border 0.2s, box-shadow 0.2s',
          '&:hover': {
            borderColor: shadcnGray[400],
            ...theme.applyStyles('dark', {
              borderColor: shadcnDarkGray[400],
            }),
          },
          [`&.${outlinedInputClasses.focused}`]: {
            borderColor: '#7f5af0',
            boxShadow: `0 0 0 2px ${alpha('#7f5af0', 0.15)}`,
          },
          [`&.${outlinedInputClasses.error}`]: {
            borderColor: theme.palette.error.main,
          },
          [`&.${outlinedInputClasses.disabled}`]: {
            backgroundColor: (theme.vars || theme).palette.action.hover,
            borderColor: (theme.vars || theme).palette.divider,
          },
          [`&.${outlinedInputClasses.sizeSmall}`]: {
            padding: '6px 10px',
            fontSize: '0.875rem',
            minHeight: '2.25rem',
          },
          minHeight: '2.5rem',
        }),
        input: {
          padding: 0,
          height: '1.4375em',
          lineHeight: 1.5,
          '&::placeholder': {
            opacity: 0.65,
            color: shadcnGray[500],
          },
        },
        notchedOutline: {
          border: 'none',
        },
      },
    },
    MuiInputLabel: {
      styleOverrides: {
        root: ({ theme }) => ({
          fontWeight: 600,
          fontSize: '0.875rem',
          lineHeight: 1.25,
          color: (theme.vars || theme).palette.text.secondary,
        }),
        outlined: ({ theme }) => ({
          zIndex: 1,
          transform: 'translate(12px, 8px) scale(1)',
          [`&.${inputLabelClasses.shrink}`]: {
            transform: 'translate(12px, -9px) scale(0.75)',
            backgroundColor: (theme.vars || theme).palette.background.paper,
            paddingLeft: 4,
            paddingRight: 4,
          },
        }),
        sizeSmall: {
          [`&.${inputLabelClasses.outlined}`]: {
            transform: 'translate(10px, 6px) scale(1)',
          },
          [`&.${inputLabelClasses.outlined}.${inputLabelClasses.shrink}`]: {
            transform: 'translate(10px, -8px) scale(0.75)',
          },
        },
      },
    },
    MuiSelect: {
      styleOverrides: {
        select: {
          display: 'flex',
          alignItems: 'center',
          padding: 0,
          minHeight: '1.4375em',
          lineHeight: 1.5,
        },
        outlined: {
          paddingRight: '32px !important',
        },
      },
    },
    MuiFormLabel: {
      styleOverrides: {
        root: ({ theme }) => ({
          fontWeight: 600,
          fontSize: '0.875rem',
          lineHeight: 1.25,
          color: (theme.vars || theme).palette.text.secondary,
          marginBottom: 6,
        }),
      },
    },
    MuiInputAdornment: {
      styleOverrides: {
        root: ({ theme }) => ({
          color: (theme.vars || theme).palette.text.secondary,
          maxHeight: 'unset',
        }),
        positionStart: {
          marginRight: 8,
        },
        positionEnd: {
          marginLeft: 8,
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          fontWeight: 600,
          fontSize: '0.85rem',
          background: shadcnGray[100],
          color: shadcnGray[900],
          border: `1px solid ${shadcnGray[200]}`,
        },
      },
    },
    MuiMenu: {
      styleOverrides: {
        paper: {
          borderRadius: 10,
          boxShadow: '0 4px 24px 0 rgba(16, 24, 40, 0.08)',
          border: `1px solid ${shadcnGray[200]}`,
        },
      },
    },
    MuiPopover: {
      styleOverrides: {
        paper: {
          borderRadius: 10,
          boxShadow: '0 4px 24px 0 rgba(16, 24, 40, 0.08)',
          border: `1px solid ${shadcnGray[200]}`,
        },
      },
    },
    MuiTabs: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          background: shadcnGray[100],
        },
        indicator: {
          background: '#7f5af0',
        },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          fontWeight: 600,
          fontSize: '0.95rem',
          color: shadcnGray[700],
          '&.Mui-selected': {
            color: '#7f5af0',
          },
        },
      },
    },
    MuiList: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          background: '#fff',
          border: `1px solid ${shadcnGray[200]}`,
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          borderRadius: 12,
          border: `1px solid ${shadcnGray[200]}`,
          boxShadow: '0 2px 8px 0 rgba(16, 24, 40, 0.04)',
        },
      },
    },
    MuiTable: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          border: `1px solid ${shadcnGray[200]}`,
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: {
          borderBottom: `1px solid ${shadcnGray[200]}`,
        },
      },
    },
    MuiAlert: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          fontWeight: 600,
          background: shadcnGray[100],
          color: shadcnGray[900],
          border: `1px solid ${shadcnGray[200]}`,
        },
      },
    },
    MuiDataGrid: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          border: `1px solid #000`,
          background: '#fff',
          color: '#000',
          fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
        },
        columnHeaders: {
          background: '#fff',
          color: '#000',
          fontWeight: 600,
          borderBottom: `1px solid #000`,
        },
        cell: {
          borderBottom: `1px solid #000`,
          fontSize: '0.95rem',
          color: '#000',
        },
        row: {
          '&:hover': {
            background: alpha('#000', 0.04),
          },
        },
        footerContainer: {
          background: '#fff',
          borderTop: `1px solid #000`,
          color: '#000',
        },
        toolbarContainer: {
          background: '#fff',
          color: '#000',
        },
      },
    },
    MuiChartsAxis: {
      styleOverrides: {
        root: {
          color: '#000',
        },
      },
    },
    MuiChartsTooltip: {
      styleOverrides: {
        root: {
          color: '#000',
          background: '#fff',
          border: '1px solid #000',
        },
      },
    },
    MuiChartsLegend: {
      styleOverrides: {
        root: {
          color: '#000',
        },
      },
    },
    MuiChartsGrid: {
      styleOverrides: {
        root: {
          borderColor: '#000',
        },
      },
    },
    // Add more component customizations as needed...
  },
});

export default shadcnTheme;
export { shadcnTheme }; 