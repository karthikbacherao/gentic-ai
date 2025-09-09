import { createBaseTheme } from './theme';
import { alpha } from '@mui/material/styles';

const black = '#111';
const white = '#fff';
const gray = {
  50: '#fafafa',
  100: '#f5f5f5',
  200: '#e5e5e5',
  300: '#d4d4d4',
  400: '#a3a3a3',
  500: '#737373',
  600: '#525252',
  700: '#404040',
  800: '#262626',
  900: '#171717',
};

const shape = { borderRadius: 16 };

const compactButton = {
  minHeight: '1.75rem',
  height: '1.75rem',
  padding: '0 0.75rem',
  fontSize: '0.85rem',
  borderRadius: shape.borderRadius,
  boxShadow: '0 2px 8px 0 rgba(0,0,0,0.10)',
};

const radixBlackWhiteTheme = createBaseTheme({
  palette: {
    mode: 'light',
    primary: { main: black, contrastText: white },
    secondary: { main: gray[700], contrastText: white },
    background: { default: white, paper: gray[50] },
    text: { primary: black, secondary: gray[700] },
    divider: gray[200],
    grey: { ...gray },
  },
  shape,
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          ...compactButton,
          textTransform: 'none',
          fontWeight: 600,
          background: white,
          color: black,
          border: `1px solid ${gray[200]}`,
          '&:hover': {
            background: gray[100],
            color: black,
          },
        },
      },
      defaultProps: {
        size: 'small',
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          borderRadius: shape.borderRadius,
          background: white,
          color: black,
          '&:hover': {
            background: gray[100],
            color: black,
          },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          borderRadius: shape.borderRadius,
          background: white,
          boxShadow: 'none',
        },
      },
      defaultProps: {
        elevation: 0,
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: shape.borderRadius,
          background: white,
          boxShadow: 'none',
        },
      },
    },
    MuiList: {
      styleOverrides: {
        root: {
          borderRadius: shape.borderRadius,
          background: white,
          boxShadow: 'none',
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 999,
          fontSize: '0.75rem',
          height: 20,
          background: gray[100],
          color: black,
        },
      },
      defaultProps: {
        size: 'small',
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: shape.borderRadius,
          fontSize: '0.95rem',
          minHeight: '2rem',
          background: white,
          boxShadow: 'none',
        },
        input: {
          padding: '0.25rem 0.5rem',
        },
      },
    },
    MuiMenu: {
      styleOverrides: {
        paper: {
          borderRadius: shape.borderRadius,
          background: white,
          boxShadow: 'none',
        },
      },
    },
    MuiPopover: {
      styleOverrides: {
        paper: {
          borderRadius: shape.borderRadius,
          background: white,
          boxShadow: 'none',
        },
      },
    },
    MuiTabs: {
      styleOverrides: {
        root: {
          minHeight: '2rem',
          borderRadius: shape.borderRadius,
          background: gray[100],
          boxShadow: 'none',
        },
        indicator: {
          background: black,
        },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          minHeight: '2rem',
          fontSize: '0.85rem',
          borderRadius: shape.borderRadius,
        },
      },
    },
    MuiDrawer: {
      defaultProps: {
        PaperProps: {
          elevation: 0,
          style: { boxShadow: 'none' },
        },
      },
      styleOverrides: {
        paper: {
          boxShadow: 'none',
        },
      },
    },
    // Add more compact/elevated overrides as needed...
  },
});

export { radixBlackWhiteTheme };

export default radixBlackWhiteTheme; 