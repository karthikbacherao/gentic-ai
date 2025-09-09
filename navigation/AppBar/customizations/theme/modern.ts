import { AppBarColorScheme, AppBarThemeCustomizations } from '../common';
import { Theme } from '@mui/material/styles';
import { AppBarBranding } from './simple';

export function getModernAppBarCustomizations(
  mode: AppBarColorScheme,
  theme: Theme,
  branding?: AppBarBranding
): AppBarThemeCustomizations {
  const primary = branding?.primary || theme.palette.primary.main;
  const secondary = branding?.secondary || theme.palette.secondary.main;
  const backgroundGradient =
    branding?.backgroundGradient || (theme.palette.background as any).gradient || `linear-gradient(90deg, ${primary}, ${secondary})`;
  const textGradient =
    branding?.textGradient || (theme.palette.text as any).gradient || `linear-gradient(90deg, ${primary}, ${secondary})`;

  const color = theme.palette.getContrastText(primary);

  return {
    background: backgroundGradient,
    boxShadow: mode === 'dark' ? theme.shadows[6] : theme.shadows[3],
    color,
    menuButton: {
      color,
      '&:hover': { backgroundColor: theme.palette.action.hover },
    },
    height: 64,
    padding: theme.spacing(0, 4),
  };
} 