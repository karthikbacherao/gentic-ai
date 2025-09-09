// TypeScript declarations for Dashboard Theme

declare module '@mui/material/styles' {
  interface Theme {
    sizing: 'dense' | 'compact' | 'comfortable';
  }
  interface ThemeOptions {
    sizing?: 'dense' | 'compact' | 'comfortable';
  }
}

export interface DashboardThemeCustomVars {
  sizing?: 'dense' | 'compact' | 'comfortable';
  borderRadius?: number;
  brandColors?: {
    primary?: Partial<{
      50: string;
      100: string;
      200: string;
      300: string;
      400: string;
      500: string;
      600: string;
      700: string;
      800: string;
      900: string;
    }>;
    secondary?: Partial<{
      50: string;
      100: string;
      200: string;
      300: string;
      400: string;
      500: string;
      600: string;
      700: string;
      800: string;
      900: string;
    }>;
    error?: Partial<{
      50: string;
      100: string;
      200: string;
      300: string;
      400: string;
      500: string;
      600: string;
      700: string;
      800: string;
      900: string;
    }>;
    warning?: Partial<{
      50: string;
      100: string;
      200: string;
      300: string;
      400: string;
      500: string;
      600: string;
      700: string;
      800: string;
      900: string;
    }>;
    info?: Partial<{
      50: string;
      100: string;
      200: string;
      300: string;
      400: string;
      500: string;
      600: string;
      700: string;
      800: string;
      900: string;
    }>;
    success?: Partial<{
      50: string;
      100: string;
      200: string;
      300: string;
      400: string;
      500: string;
      600: string;
      700: string;
      800: string;
      900: string;
    }>;
    grey?: Partial<{
      50: string;
      100: string;
      200: string;
      300: string;
      400: string;
      500: string;
      600: string;
      700: string;
      800: string;
      900: string;
    }>;
  };
  [key: string]: any;
}

export interface DashboardThemeOptions {
  customVars?: DashboardThemeCustomVars;
}

export declare function dashboardTheme(options?: DashboardThemeOptions): import('@mui/material/styles').Theme;

export interface DashboardExampleProps {
  sizing?: 'dense' | 'compact' | 'comfortable';
}

export declare function DashboardExample(props: DashboardExampleProps): JSX.Element; 