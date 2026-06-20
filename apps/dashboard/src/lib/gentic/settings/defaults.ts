import type { GenticOperatorSettings } from './types';
import { genticDefaultModelId } from '@/cms/gentic-dashboard';

/** Tenant-wide operator defaults stored under userId `system` in AskbSettings. */
export const GENTIC_SETTINGS_SCOPE_USER_ID = 'system' as const;

export const DEFAULT_GENTIC_OPERATOR_SETTINGS: GenticOperatorSettings = {
  model: genticDefaultModelId,
  voiceEnabled: true,
  showVideos: true,
  showFollowups: true,
  theme: 'dashboard',
  customCss: '',
  colorMode: 'system',
  uiThemeId: 'dashboard',
  sizing: 'compact',
  primaryColor: '#1976d2',
  secondaryColor: '#9c27b0',
  borderRadius: 8,
};
