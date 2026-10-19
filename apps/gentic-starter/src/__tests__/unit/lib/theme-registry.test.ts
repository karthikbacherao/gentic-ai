import { describe, expect, it } from 'vitest';
import { createAppTheme, isThemeId, listThemeIds, STYLE_THEME_IDS } from '@/theme';
import { darkStyle } from '@/theme/styles/dark';

describe('theme registry', () => {
  it('ST-U-THEME-001: exposes five light style ids including shadcn', () => {
    expect(listThemeIds()).toEqual(['dashboard', 'modern', 'classic', 'grayscale', 'shadcn']);
    expect(STYLE_THEME_IDS).toHaveLength(5);
  });

  it('ST-U-THEME-002: builds distinct palettes per light style', () => {
    const dashboard = createAppTheme('dashboard', 'compact', 'light');
    const modern = createAppTheme('modern', 'compact', 'light');
    const classic = createAppTheme('classic', 'compact', 'light');
    const grayscale = createAppTheme('grayscale', 'compact', 'light');
    const shadcn = createAppTheme('shadcn', 'compact', 'light');

    expect(dashboard.palette.primary.main).toBe('#2563eb');
    expect(modern.palette.primary.main).toBe('#7c3aed');
    expect(classic.palette.primary.main).toBe('#1976d2');
    expect(grayscale.palette.primary.main).toBe('#171717');
    expect(shadcn.palette.primary.main).toBe('#18181b');
  });

  it('ST-U-THEME-003: honors sizing and rejects unknown ids', () => {
    const dense = createAppTheme('dashboard', 'dense', 'light');
    const comfortable = createAppTheme('dashboard', 'comfortable', 'light');
    expect(dense.spacing(1)).not.toBe(comfortable.spacing(1));
    expect(isThemeId('dashboard')).toBe(true);
    expect(isThemeId('material')).toBe(false);
  });

  it('ST-U-THEME-004: dark mode uses the dedicated dark theme palette', () => {
    const dark = createAppTheme('dashboard', 'compact', 'dark');
    expect(dark.palette.mode).toBe('dark');
    expect(dark.palette.background.default).toBe(darkStyle.palette.background);
    expect(dark.palette.background.paper).toBe(darkStyle.palette.paper);
    expect(dark.genticColorMode).toBe('dark');
    expect(dark.genticThemeId).toBe('dashboard');
  });
});
