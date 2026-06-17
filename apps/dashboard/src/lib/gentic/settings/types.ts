export const GENTIC_OPERATOR_SETTINGS_KEYS = [
  'model',
  'voiceEnabled',
  'showVideos',
  'showFollowups',
  'theme',
  'customCss',
  'colorMode',
  'density',
] as const;

export type GenticOperatorSettingsKey = (typeof GENTIC_OPERATOR_SETTINGS_KEYS)[number];

export type GenticOperatorSettings = {
  model: string;
  voiceEnabled: boolean;
  showVideos: boolean;
  showFollowups: boolean;
  theme: string;
  customCss: string;
  colorMode: 'light' | 'dark' | 'system';
  density: 'compact' | 'standard' | 'comfortable';
};

export const GENTIC_TEAM_ROLES = ['admin', 'user', 'viewer'] as const;
export type GenticTeamRole = (typeof GENTIC_TEAM_ROLES)[number];

export type GenticTeamMember = {
  id: string;
  email: string;
  role: GenticTeamRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  isCurrentUser: boolean;
};
