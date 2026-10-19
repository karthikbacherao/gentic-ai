import { alpha, createTheme } from '@mui/material/styles';
import type { Theme } from '@mui/material/styles';
import type { ColorMode, Sizing, StyleThemeId } from './types';

declare module '@mui/material/styles' {
  interface Theme {
    sizing: Sizing;
    genticThemeId: StyleThemeId;
    genticColorMode: ColorMode;
  }
  interface ThemeOptions {
    sizing?: Sizing;
    genticThemeId?: StyleThemeId;
    genticColorMode?: ColorMode;
  }
}

export type PaletteSpec = {
  primary: string;
  primaryDark: string;
  secondary: string;
  background: string;
  paper: string;
  text: string;
  textSecondary: string;
  divider: string;
};

export type StyleSpec = {
  id: StyleThemeId | 'dark';
  cssVarPrefix: string;
  radius: number;
  headingWeight: number;
  fontFamily?: string;
  palette: PaletteSpec;
};

const sizingOptions: Record<Sizing, { spacing: number; fontSize: number; buttonPaddingY: number }> = {
  dense: { spacing: 6, fontSize: 13, buttonPaddingY: 4 },
  compact: { spacing: 8, fontSize: 14, buttonPaddingY: 6 },
  comfortable: { spacing: 10, fontSize: 16, buttonPaddingY: 8 },
};

/** Static labels above outlined fields — no floating/shrink notch. */
function formFieldComponents(radius: number): Theme['components'] {
  return {
    MuiFormControl: {
      styleOverrides: {
        root: {
          gap: 0,
        },
      },
    },
    MuiInputLabel: {
      defaultProps: { shrink: false },
      styleOverrides: {
        root: {
          position: 'relative',
          transform: 'none',
          maxWidth: '100%',
          marginBottom: 2,
          fontSize: '0.8125rem',
          fontWeight: 500,
          color: 'text.secondary',
          '&.Mui-focused': { transform: 'none', color: 'primary.main' },
          '&.MuiInputLabel-shrink': { transform: 'none' },
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: radius,
          '& legend': { display: 'none' },
        },
        input: {
          padding: '8px 12px',
        },
        inputSizeSmall: {
          padding: '6px 10px',
        },
      },
    },
    MuiSelect: {
      defaultProps: { notched: false },
      styleOverrides: {
        root: {
          '&.MuiInputBase-sizeSmall .MuiSelect-select': {
            padding: '6px 28px 6px 10px',
          },
        },
        select: {
          minHeight: 'unset',
          padding: '8px 32px 8px 12px',
        },
      },
    },
    MuiTextField: {
      defaultProps: { InputLabelProps: { shrink: false } },
    },
  };
}

/** Nav + surfaces shared across light styles. */
function shellComponents(radius: number): Theme['components'] {
  return {
    MuiListItemButton: {
      styleOverrides: {
        root: ({ theme }) => ({
          borderRadius: Math.max(radius - 2, 4),
          marginInline: 4,
          marginBottom: 2,
          '&.Mui-selected': {
            backgroundColor: alpha(theme.palette.primary.main, 0.1),
            color: theme.palette.primary.main,
            '& .MuiListItemIcon-root': { color: theme.palette.primary.main },
            '&:hover': {
              backgroundColor: alpha(theme.palette.primary.main, 0.14),
            },
          },
        }),
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: ({ theme }) => ({
          borderRight: '1px solid',
          borderColor: theme.palette.divider,
        }),
      },
    },
  };
}

function shadcnComponents(spec: StyleSpec, sizing: Sizing): Theme['components'] {
  const selected = sizingOptions[sizing];
  return {
    ...formFieldComponents(spec.radius),
    ...shellComponents(spec.radius),
    MuiButton: {
      defaultProps: { disableElevation: true, disableRipple: true },
      styleOverrides: {
        root: {
          textTransform: 'none',
          borderRadius: spec.radius,
          fontWeight: 500,
          fontSize: '0.875rem',
          paddingTop: selected.buttonPaddingY,
          paddingBottom: selected.buttonPaddingY,
          boxShadow: 'none',
        },
        outlined: ({ theme }) => ({
          borderColor: theme.palette.divider,
          '&:hover': { backgroundColor: theme.palette.action.hover },
        }),
      },
    },
    MuiCard: {
      defaultProps: { variant: 'outlined', elevation: 0 },
      styleOverrides: {
        root: ({ theme }) => ({
          borderRadius: spec.radius + 2,
          borderColor: theme.palette.divider,
          boxShadow: 'none',
        }),
      },
    },
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: ({ theme }) => ({
          borderRadius: spec.radius + 2,
          backgroundImage: 'none',
        }),
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { borderRadius: spec.radius, fontWeight: 500 },
      },
    },
  };
}

function darkComponents(spec: StyleSpec, sizing: Sizing): Theme['components'] {
  const selected = sizingOptions[sizing];
  return {
    ...formFieldComponents(spec.radius),
    ...shellComponents(spec.radius),
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          textTransform: 'none',
          borderRadius: spec.radius,
          fontWeight: 600,
          paddingTop: selected.buttonPaddingY,
          paddingBottom: selected.buttonPaddingY,
        },
      },
    },
    MuiCard: {
      defaultProps: { variant: 'outlined', elevation: 0 },
      styleOverrides: {
        root: ({ theme }) => ({
          borderRadius: spec.radius,
          borderColor: theme.palette.divider,
          backgroundImage: 'none',
        }),
      },
    },
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          borderRadius: spec.radius,
          backgroundImage: 'none',
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { borderRadius: spec.radius },
      },
    },
  };
}

function defaultComponents(spec: StyleSpec, sizing: Sizing): Theme['components'] {
  const selected = sizingOptions[sizing];
  const styleId = spec.id === 'dark' ? 'dashboard' : spec.id;
  const isModern = styleId === 'modern';
  const isClassic = styleId === 'classic';
  const isGrayscale = styleId === 'grayscale';

  return {
    ...formFieldComponents(spec.radius),
    ...shellComponents(spec.radius),
    MuiButton: {
      defaultProps: { disableElevation: !isClassic },
      styleOverrides: {
        root: {
          textTransform: isClassic ? 'uppercase' : 'none',
          fontWeight: isClassic ? 500 : 600,
          letterSpacing: isClassic ? '0.028em' : undefined,
          borderRadius: isModern ? 999 : spec.radius,
          paddingTop: selected.buttonPaddingY,
          paddingBottom: selected.buttonPaddingY,
          paddingLeft: isModern ? 18 : undefined,
          paddingRight: isModern ? 18 : undefined,
          ...(isModern
            ? {
                transition: 'transform 0.15s ease',
                '&:hover': { transform: 'translateY(-1px)' },
              }
            : {}),
        },
        containedPrimary: isModern
          ? {
              boxShadow: '0 4px 14px rgba(124, 58, 237, 0.25)',
              '&:hover': { boxShadow: '0 6px 18px rgba(124, 58, 237, 0.3)' },
            }
          : undefined,
      },
    },
    MuiCard: {
      defaultProps: { variant: isClassic ? undefined : 'outlined', elevation: isClassic ? 1 : 0 },
      styleOverrides: {
        root: ({ theme }) => ({
          borderRadius: spec.radius,
          ...(isClassic
            ? {}
            : {
                borderColor: theme.palette.divider,
                boxShadow: isModern ? '0 8px 24px -12px rgba(0,0,0,0.1)' : 'none',
              }),
        }),
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          borderRadius: spec.radius,
          ...(isModern ? { boxShadow: '0 8px 24px -12px rgba(0,0,0,0.08)' } : {}),
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: { boxShadow: isClassic ? undefined : 'none', backgroundImage: 'none' },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: isGrayscale ? 4 : isModern ? 999 : spec.radius,
          fontWeight: 500,
        },
      },
    },
  };
}

export function createStyleTheme(
  spec: StyleSpec,
  sizing: Sizing,
  options: { styleThemeId: StyleThemeId; colorMode: ColorMode },
): Theme {
  const selected = sizingOptions[sizing];
  const fontFamily =
    spec.fontFamily ?? ['Inter', 'Roboto', 'Helvetica', 'Arial', 'sans-serif'].join(',');
  const isDarkDedicated = spec.id === 'dark';
  const styleId = isDarkDedicated ? 'dashboard' : spec.id;

  const components = isDarkDedicated
    ? darkComponents(spec, sizing)
    : styleId === 'shadcn'
      ? shadcnComponents(spec, sizing)
      : defaultComponents(spec, sizing);

  return createTheme({
    palette: {
      mode: options.colorMode,
      primary: {
        main: spec.palette.primary,
        dark: spec.palette.primaryDark,
        contrastText: '#ffffff',
      },
      secondary: {
        main: spec.palette.secondary,
        contrastText: styleId === 'shadcn' ? spec.palette.text : '#ffffff',
      },
      background: { default: spec.palette.background, paper: spec.palette.paper },
      text: { primary: spec.palette.text, secondary: spec.palette.textSecondary },
      divider: spec.palette.divider,
    },
    sizing,
    genticThemeId: options.styleThemeId,
    genticColorMode: options.colorMode,
    spacing: selected.spacing,
    shape: { borderRadius: spec.radius },
    typography: {
      fontFamily,
      fontSize: selected.fontSize,
      h1: { fontWeight: spec.headingWeight, letterSpacing: '-0.02em' },
      h2: { fontWeight: spec.headingWeight, letterSpacing: '-0.015em' },
      h3: { fontWeight: spec.headingWeight, letterSpacing: '-0.01em' },
      h4: { fontWeight: spec.headingWeight, fontSize: '1.5rem' },
      h5: { fontWeight: spec.headingWeight },
      h6: { fontWeight: spec.headingWeight },
      body1: { lineHeight: 1.6 },
      body2: { lineHeight: 1.55 },
      button: styleId === 'shadcn' || styleId === 'modern' ? { fontWeight: 600, textTransform: 'none' } : undefined,
    },
    components,
  });
}
