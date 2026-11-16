import { createTheme } from '@mui/material/styles';

/**
 * Flat modern marketing theme — MUI as a primitive kit, not a Material look.
 * Rounded, no elevation, no ripples, hairline borders.
 */
export const landingTheme = createTheme({
  cssVariables: true,
  palette: {
    mode: 'light',
    primary: {
      main: '#111827',
      dark: '#030712',
      light: '#374151',
      contrastText: '#FAFAFA',
    },
    secondary: {
      main: '#6B7280',
      contrastText: '#FFFFFF',
    },
    background: {
      default: '#FAFAFA',
      paper: '#FFFFFF',
    },
    text: {
      primary: '#111827',
      secondary: '#6B7280',
    },
    divider: '#E5E7EB',
    action: {
      hover: 'rgba(17, 24, 39, 0.04)',
      selected: 'rgba(17, 24, 39, 0.06)',
      focus: 'rgba(17, 24, 39, 0.08)',
      disabled: 'rgba(17, 24, 39, 0.28)',
      disabledBackground: 'rgba(17, 24, 39, 0.06)',
    },
  },
  typography: {
    fontFamily: [
      '"Source Sans 3"',
      'ui-sans-serif',
      'system-ui',
      '-apple-system',
      'BlinkMacSystemFont',
      'sans-serif',
    ].join(','),
    h1: { fontWeight: 650, letterSpacing: '-0.03em', lineHeight: 1.12 },
    h2: { fontWeight: 650, letterSpacing: '-0.025em', lineHeight: 1.18 },
    h3: { fontWeight: 600, letterSpacing: '-0.02em', lineHeight: 1.25 },
    h6: { fontWeight: 500, letterSpacing: '-0.01em', lineHeight: 1.4 },
    subtitle1: { fontWeight: 600, letterSpacing: '-0.01em' },
    overline: {
      fontWeight: 600,
      letterSpacing: '0.08em',
      fontSize: '0.7rem',
      textTransform: 'uppercase',
      color: '#6B7280',
    },
    button: {
      textTransform: 'none',
      fontWeight: 600,
      letterSpacing: '-0.01em',
    },
    body1: { lineHeight: 1.55 },
    body2: { lineHeight: 1.5 },
  },
  shape: { borderRadius: 14 },
  shadows: Array(25).fill('none') as unknown as ReturnType<typeof createTheme>['shadows'],
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundImage: 'none',
        },
      },
    },
    MuiButtonBase: {
      defaultProps: {
        disableRipple: true,
        disableTouchRipple: true,
      },
    },
    MuiButton: {
      defaultProps: {
        disableElevation: true,
        disableRipple: true,
        disableFocusRipple: true,
      },
      styleOverrides: {
        root: {
          borderRadius: 999,
          paddingInline: 20,
          paddingBlock: 10,
          boxShadow: 'none',
          transition: 'background-color 120ms ease, border-color 120ms ease, color 120ms ease',
          '&:hover': { boxShadow: 'none' },
          '&:active': { boxShadow: 'none' },
        },
        contained: {
          backgroundColor: '#111827',
          color: '#FAFAFA',
          '&:hover': { backgroundColor: '#030712' },
          '&.Mui-disabled': {
            backgroundColor: '#E5E7EB',
            color: '#9CA3AF',
          },
        },
        outlined: {
          borderColor: '#E5E7EB',
          backgroundColor: 'transparent',
          '&:hover': {
            borderColor: '#D1D5DB',
            backgroundColor: 'rgba(17, 24, 39, 0.03)',
          },
        },
        text: {
          '&:hover': { backgroundColor: 'rgba(17, 24, 39, 0.04)' },
        },
      },
    },
    MuiIconButton: {
      defaultProps: { disableRipple: true },
      styleOverrides: {
        root: { borderRadius: 12 },
      },
    },
    MuiChip: {
      defaultProps: { clickable: false },
      styleOverrides: {
        root: {
          borderRadius: 999,
          height: 28,
          fontWeight: 500,
          backgroundColor: '#F3F4F6',
          border: '1px solid #E5E7EB',
          color: '#374151',
        },
        outlined: {
          backgroundColor: 'transparent',
          borderColor: '#E5E7EB',
        },
        colorPrimary: {
          backgroundColor: '#111827',
          borderColor: '#111827',
          color: '#FAFAFA',
          '&.MuiChip-outlined': {
            backgroundColor: 'transparent',
            color: '#111827',
            borderColor: '#D1D5DB',
          },
        },
      },
    },
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          backgroundImage: 'none',
          boxShadow: 'none',
          border: '1px solid #E5E7EB',
          borderRadius: 14,
        },
      },
    },
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          boxShadow: 'none',
          border: '1px solid #E5E7EB',
          borderRadius: 14,
        },
      },
    },
    MuiInputLabel: {
      defaultProps: { shrink: true },
      styleOverrides: {
        root: {
          position: 'relative',
          transform: 'none',
          marginBottom: 8,
          fontSize: '0.8125rem',
          fontWeight: 600,
          color: '#374151',
          '&.Mui-focused': { color: '#111827' },
          '&.MuiInputLabel-shrink': { transform: 'none' },
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          backgroundColor: '#FFFFFF',
          transition: 'border-color 120ms ease, background-color 120ms ease',
          '& legend': { display: 'none' },
          '& .MuiOutlinedInput-notchedOutline': {
            borderColor: '#E5E7EB',
          },
          '&:hover .MuiOutlinedInput-notchedOutline': {
            borderColor: '#D1D5DB',
          },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
            borderColor: '#111827',
            borderWidth: 1,
          },
        },
        input: { padding: '11px 14px' },
        multiline: { padding: 0 },
      },
    },
    MuiFormHelperText: {
      styleOverrides: {
        root: { marginLeft: 0, marginTop: 8, color: '#9CA3AF' },
      },
    },
    MuiListItem: {
      styleOverrides: {
        root: {
          paddingLeft: 0,
          paddingRight: 0,
        },
      },
    },
    MuiDivider: {
      styleOverrides: {
        root: { borderColor: '#E5E7EB' },
      },
    },
    MuiLink: {
      defaultProps: { underline: 'hover' },
      styleOverrides: {
        root: { color: '#111827' },
      },
    },
  },
});
