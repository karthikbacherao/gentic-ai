export const GENTIC_UI_THEME_IDS = [
  'material',
  'base',
  'grayscale',
  'gradient',
  'dashboard',
  'radix',
  'shadcn',
] as const;

export type GenticUiThemeId = (typeof GENTIC_UI_THEME_IDS)[number];

export const GENTIC_SIZING_OPTIONS = ['dense', 'compact', 'comfortable'] as const;
export type GenticSizing = (typeof GENTIC_SIZING_OPTIONS)[number];

export const GENTIC_OPERATOR_SETTINGS_KEYS = [
  'model',
  'voiceEnabled',
  'showVideos',
  'showFollowups',
  'theme',
  'customCss',
  'colorMode',
  'uiThemeId',
  'sizing',
  'primaryColor',
  'secondaryColor',
  'borderRadius',
] as const;

export type GenticOperatorSettingsKey = (typeof GENTIC_OPERATOR_SETTINGS_KEYS)[number];

export type GenticOperatorSettings = {
  model: string;
  voiceEnabled: boolean;
  showVideos: boolean;
  showFollowups: boolean;
  /** Chat / widget theme preset */
  theme: string;
  customCss: string;
  colorMode: 'light' | 'dark' | 'system';
  /** Dashboard shell theme (AppTheme) */
  uiThemeId: GenticUiThemeId;
  sizing: GenticSizing;
  primaryColor: string;
  secondaryColor: string;
  borderRadius: number;
};

export const GENTIC_TEAM_ROLES = ['admin', 'manager', 'editor', 'viewer'] as const;
export type GenticTeamRole = (typeof GENTIC_TEAM_ROLES)[number];

export type GenticTeamMember = {
  id: string;
  email: string;
  /** Stored role; prefer {@link GenticTeamRole}. Legacy rows may still have `user`. */
  role: GenticTeamRole | 'user' | (string & {});
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  isCurrentUser: boolean;
};
