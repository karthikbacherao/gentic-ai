'use client';

import * as React from 'react';
import { ThemeProvider } from '@mui/material/styles';
import { createAppTheme } from './registry';
import {
  COLOR_MODE_STORAGE_KEY,
  DEFAULT_COLOR_MODE,
  DEFAULT_SIZING,
  DEFAULT_STYLE_THEME_ID,
  isColorMode,
  isSizing,
  isStyleThemeId,
  SIZING_STORAGE_KEY,
  STYLE_THEME_STORAGE_KEY,
  type ColorMode,
  type Sizing,
  type StyleThemeId,
} from './types';

type AppearanceContextValue = {
  styleThemeId: StyleThemeId;
  colorMode: ColorMode;
  sizing: Sizing;
  setStyleThemeId: (id: StyleThemeId) => void;
  setColorMode: (mode: ColorMode) => void;
  setSizing: (sizing: Sizing) => void;
  /** @deprecated use styleThemeId */
  themeId: StyleThemeId;
  /** @deprecated use setStyleThemeId */
  setThemeId: (id: StyleThemeId) => void;
};

const AppearanceContext = React.createContext<AppearanceContextValue | null>(null);

function readStoredStyleThemeId(): StyleThemeId {
  if (typeof window === 'undefined') return DEFAULT_STYLE_THEME_ID;
  const stored = window.localStorage.getItem(STYLE_THEME_STORAGE_KEY);
  return stored && isStyleThemeId(stored) ? stored : DEFAULT_STYLE_THEME_ID;
}

function readStoredColorMode(): ColorMode {
  if (typeof window === 'undefined') return DEFAULT_COLOR_MODE;
  const stored = window.localStorage.getItem(COLOR_MODE_STORAGE_KEY);
  return stored && isColorMode(stored) ? stored : DEFAULT_COLOR_MODE;
}

function readStoredSizing(): Sizing {
  if (typeof window === 'undefined') return DEFAULT_SIZING;
  const stored = window.localStorage.getItem(SIZING_STORAGE_KEY);
  return stored && isSizing(stored) ? stored : DEFAULT_SIZING;
}

export function AppThemeProvider({ children }: { children: React.ReactNode }) {
  const [styleThemeId, setStyleThemeIdState] = React.useState<StyleThemeId>(DEFAULT_STYLE_THEME_ID);
  const [colorMode, setColorModeState] = React.useState<ColorMode>(DEFAULT_COLOR_MODE);
  const [sizing, setSizingState] = React.useState<Sizing>(DEFAULT_SIZING);
  const [hydrated, setHydrated] = React.useState(false);

  React.useEffect(() => {
    setStyleThemeIdState(readStoredStyleThemeId());
    setColorModeState(readStoredColorMode());
    setSizingState(readStoredSizing());
    setHydrated(true);
  }, []);

  const setStyleThemeId = React.useCallback((id: StyleThemeId) => {
    setStyleThemeIdState(id);
    window.localStorage.setItem(STYLE_THEME_STORAGE_KEY, id);
  }, []);

  const setColorMode = React.useCallback((mode: ColorMode) => {
    setColorModeState(mode);
    window.localStorage.setItem(COLOR_MODE_STORAGE_KEY, mode);
  }, []);

  const setSizing = React.useCallback((next: Sizing) => {
    setSizingState(next);
    window.localStorage.setItem(SIZING_STORAGE_KEY, next);
  }, []);

  const theme = React.useMemo(
    () => createAppTheme(styleThemeId, sizing, colorMode),
    [styleThemeId, sizing, colorMode],
  );

  const value = React.useMemo(
    () => ({
      styleThemeId,
      colorMode,
      sizing,
      setStyleThemeId,
      setColorMode,
      setSizing,
      themeId: styleThemeId,
      setThemeId: setStyleThemeId,
    }),
    [styleThemeId, colorMode, sizing, setStyleThemeId, setColorMode, setSizing],
  );

  return (
    <AppearanceContext.Provider value={value}>
      <ThemeProvider theme={theme} disableTransitionOnChange>
        <div
          data-gentic-theme={styleThemeId}
          data-gentic-color-mode={colorMode}
          data-gentic-sizing={sizing}
          data-hydrated={hydrated ? 'true' : 'false'}
        >
          {children}
        </div>
      </ThemeProvider>
    </AppearanceContext.Provider>
  );
}

export function useAppearance(): AppearanceContextValue {
  const context = React.useContext(AppearanceContext);
  if (!context) {
    throw new Error('useAppearance must be used within AppThemeProvider');
  }
  return context;
}
