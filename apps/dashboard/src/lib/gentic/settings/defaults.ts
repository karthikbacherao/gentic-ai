import type { GenticOperatorSettings } from './types';

/** Tenant-wide operator defaults stored under userId `system` in AskbSettings. */
export const GENTIC_SETTINGS_SCOPE_USER_ID = 'system' as const;

export const DEFAULT_GENTIC_OPERATOR_SETTINGS: GenticOperatorSettings = {
  model: 'gpt-4o-mini',
  voiceEnabled: true,
  showVideos: true,
  showFollowups: true,
  theme: 'dashboard',
  customCss: '',
  colorMode: 'system',
  density: 'standard',
};
