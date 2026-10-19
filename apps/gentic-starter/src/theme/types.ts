export const STYLE_THEME_IDS = ['dashboard', 'modern', 'classic', 'grayscale', 'shadcn'] as const;

export type StyleThemeId = (typeof STYLE_THEME_IDS)[number];

export const COLOR_MODES = ['light', 'dark'] as const;

export type ColorMode = (typeof COLOR_MODES)[number];

/** @deprecated Use STYLE_THEME_IDS — kept for existing imports during migration */
export const THEME_IDS = STYLE_THEME_IDS;

export type ThemeId = StyleThemeId;

export const SIZING_IDS = ['dense', 'compact', 'comfortable'] as const;

export type Sizing = (typeof SIZING_IDS)[number];

export const DEFAULT_STYLE_THEME_ID: StyleThemeId = 'dashboard';
export const DEFAULT_THEME_ID: StyleThemeId = DEFAULT_STYLE_THEME_ID;
export const DEFAULT_SIZING: Sizing = 'compact';
export const DEFAULT_COLOR_MODE: ColorMode = 'light';

export function isStyleThemeId(value: string): value is StyleThemeId {
  return (STYLE_THEME_IDS as readonly string[]).includes(value);
}

export function isThemeId(value: string): value is StyleThemeId {
  return isStyleThemeId(value);
}

export function isSizing(value: string): value is Sizing {
  return (SIZING_IDS as readonly string[]).includes(value);
}

export function isColorMode(value: string): value is ColorMode {
  return (COLOR_MODES as readonly string[]).includes(value);
}

export const STYLE_THEME_STORAGE_KEY = 'gentic-starter-theme-id';
export const THEME_STORAGE_KEY = STYLE_THEME_STORAGE_KEY;
export const COLOR_MODE_STORAGE_KEY = 'gentic-starter-color-mode';
export const SIZING_STORAGE_KEY = 'gentic-starter-sizing';
