import type { Theme } from '@mui/material/styles';
import { createStyleTheme } from './create-style-theme';
import { dashboardStyle } from './styles/dashboard';
import { modernStyle } from './styles/modern';
import { classicStyle } from './styles/classic';
import { grayscaleStyle } from './styles/grayscale';
import { shadcnStyle } from './styles/shadcn';
import { darkStyle } from './styles/dark';
import {
  DEFAULT_STYLE_THEME_ID,
  type ColorMode,
  type Sizing,
  type StyleThemeId,
} from './types';

const lightStyleById = {
  dashboard: dashboardStyle,
  modern: modernStyle,
  classic: classicStyle,
  grayscale: grayscaleStyle,
  shadcn: shadcnStyle,
} as const;

export function createAppTheme(
  styleThemeId: StyleThemeId,
  sizing: Sizing,
  colorMode: ColorMode = 'light',
): Theme {
  const spec =
    colorMode === 'dark'
      ? darkStyle
      : lightStyleById[styleThemeId] ?? lightStyleById[DEFAULT_STYLE_THEME_ID];

  return createStyleTheme(spec, sizing, { styleThemeId, colorMode });
}

export function listThemeIds(): StyleThemeId[] {
  return Object.keys(lightStyleById) as StyleThemeId[];
}
