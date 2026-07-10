/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * CSS variable presets for askable-ws-multi — aligned with @repo/themes AppTheme ids.
 */

export type AskableWsMultiThemeId = 'shadcn' | 'material' | 'dashboard' | 'modern' | 'custom';

export type AskableWsMultiSpacing = 'compact' | 'dense' | 'standard';

export type AskableWsMultiThemeTokens = Record<string, string>;

const SPACING_PRESETS: Record<AskableWsMultiSpacing, Partial<AskableWsMultiThemeTokens>> = {
  dense: {
    '--awm-space-xs': '4px',
    '--awm-space-sm': '6px',
    '--awm-space-md': '8px',
    '--awm-space-lg': '12px',
    '--awm-font-size': '13px',
    '--awm-font-size-sm': '11px',
    '--awm-radius-sm': '6px',
    '--awm-radius-md': '8px',
    '--awm-radius-lg': '10px',
  },
  compact: {
    '--awm-space-xs': '6px',
    '--awm-space-sm': '8px',
    '--awm-space-md': '10px',
    '--awm-space-lg': '14px',
    '--awm-font-size': '14px',
    '--awm-font-size-sm': '12px',
    '--awm-radius-sm': '8px',
    '--awm-radius-md': '10px',
    '--awm-radius-lg': '12px',
  },
  standard: {
    '--awm-space-xs': '8px',
    '--awm-space-sm': '10px',
    '--awm-space-md': '12px',
    '--awm-space-lg': '16px',
    '--awm-font-size': '14px',
    '--awm-font-size-sm': '12px',
    '--awm-radius-sm': '8px',
    '--awm-radius-md': '12px',
    '--awm-radius-lg': '16px',
  },
};

/** Mirrors getSpacingForTheme() in askable chat pages. */
export function getSpacingForAskableWsMultiTheme(
  themeId: AskableWsMultiThemeId | string,
): AskableWsMultiSpacing {
  switch (themeId) {
    case 'dashboard':
    case 'modern':
      return 'compact';
    case 'shadcn':
      return 'dense';
    case 'material':
    case 'custom':
    default:
      return 'standard';
  }
}

export function resolveAskableWsMultiThemeId(
  themeId?: string | null,
  fallback: AskableWsMultiThemeId = 'dashboard',
): AskableWsMultiThemeId {
  const normalized = (themeId || '').trim().toLowerCase();
  if (normalized === 'gradient') {
    return 'modern';
  }
  if (
    normalized === 'shadcn' ||
    normalized === 'material' ||
    normalized === 'dashboard' ||
    normalized === 'modern' ||
    normalized === 'custom'
  ) {
    return normalized;
  }
  return fallback;
}

const COLOR_PRESETS: Record<AskableWsMultiThemeId, AskableWsMultiThemeTokens> = {
  shadcn: {
    '--awm-font-family': "Inter, ui-sans-serif, system-ui, sans-serif",
    '--awm-bg': '#ffffff',
    '--awm-surface': '#f8f9fa',
    '--awm-surface-muted': '#f1f3f5',
    '--awm-border': '#e9ecef',
    '--awm-text': '#212529',
    '--awm-text-muted': '#868e96',
    '--awm-primary': '#11181c',
    '--awm-primary-contrast': '#ffffff',
    '--awm-accent': '#7f5af0',
    '--awm-user-bubble-bg': '#11181c',
    '--awm-user-bubble-text': '#ffffff',
    '--awm-assistant-bubble-bg': '#f1f3f5',
    '--awm-assistant-bubble-text': '#212529',
    '--awm-workflow-bg': '#f8f9fa',
    '--awm-chip-bg': '#ede9fe',
    '--awm-chip-text': '#5b21b6',
    '--awm-error': '#dc2626',
    '--awm-shadow': '0 8px 24px rgba(17, 24, 28, 0.08)',
    '--awm-header-bg': '#f8f9fa',
  },
  material: {
    '--awm-font-family': "Roboto, Helvetica, Arial, sans-serif",
    '--awm-bg': '#ffffff',
    '--awm-surface': '#fafafa',
    '--awm-surface-muted': '#f5f5f5',
    '--awm-border': '#e0e0e0',
    '--awm-text': 'rgba(0, 0, 0, 0.87)',
    '--awm-text-muted': 'rgba(0, 0, 0, 0.6)',
    '--awm-primary': '#1976d2',
    '--awm-primary-contrast': '#ffffff',
    '--awm-accent': '#9c27b0',
    '--awm-user-bubble-bg': '#1976d2',
    '--awm-user-bubble-text': '#ffffff',
    '--awm-assistant-bubble-bg': '#f5f5f5',
    '--awm-assistant-bubble-text': 'rgba(0, 0, 0, 0.87)',
    '--awm-workflow-bg': '#fff8e1',
    '--awm-chip-bg': '#e3f2fd',
    '--awm-chip-text': '#1565c0',
    '--awm-error': '#d32f2f',
    '--awm-shadow': '0px 3px 5px -1px rgba(0,0,0,0.2), 0px 6px 10px 0px rgba(0,0,0,0.14)',
    '--awm-header-bg': '#fafafa',
  },
  dashboard: {
    '--awm-font-family': "Inter, ui-sans-serif, system-ui, sans-serif",
    '--awm-bg': '#ffffff',
    '--awm-surface': '#f8fafc',
    '--awm-surface-muted': '#f1f5f9',
    '--awm-border': '#e2e8f0',
    '--awm-text': '#0f172a',
    '--awm-text-muted': '#64748b',
    '--awm-primary': '#2563eb',
    '--awm-primary-contrast': '#ffffff',
    '--awm-accent': '#3b82f6',
    '--awm-user-bubble-bg': '#2563eb',
    '--awm-user-bubble-text': '#ffffff',
    '--awm-assistant-bubble-bg': '#f1f5f9',
    '--awm-assistant-bubble-text': '#0f172a',
    '--awm-workflow-bg': '#eff6ff',
    '--awm-chip-bg': '#dbeafe',
    '--awm-chip-text': '#1d4ed8',
    '--awm-error': '#dc2626',
    '--awm-shadow': '0 10px 30px rgba(15, 23, 42, 0.08)',
    '--awm-header-bg': '#f8fafc',
  },
  modern: {
    '--awm-font-family': "Inter, sans-serif",
    '--awm-bg': 'rgba(255, 255, 255, 0.92)',
    '--awm-surface': 'rgba(255, 255, 255, 0.85)',
    '--awm-surface-muted': '#f1f5f9',
    '--awm-border': '#cbd5e1',
    '--awm-text': '#0f172a',
    '--awm-text-muted': '#64748b',
    '--awm-primary': '#2196f3',
    '--awm-primary-contrast': '#ffffff',
    '--awm-accent': '#22c55e',
    '--awm-user-bubble-bg': 'linear-gradient(135deg, #2196f3 0%, #22c55e 100%)',
    '--awm-user-bubble-text': '#ffffff',
    '--awm-assistant-bubble-bg': 'rgba(241, 245, 249, 0.95)',
    '--awm-assistant-bubble-text': '#0f172a',
    '--awm-workflow-bg': 'rgba(227, 242, 253, 0.8)',
    '--awm-chip-bg': '#dcfce7',
    '--awm-chip-text': '#166534',
    '--awm-error': '#dc2626',
    '--awm-shadow': '0 12px 32px rgba(33, 150, 243, 0.15)',
    '--awm-header-bg': 'linear-gradient(90deg, rgba(144, 202, 249, 0.25), rgba(174, 213, 129, 0.25))',
  },
  custom: {
    '--awm-font-family': "Inter, ui-sans-serif, system-ui, sans-serif",
    '--awm-bg': '#ffffff',
    '--awm-surface': '#f8fafc',
    '--awm-surface-muted': '#f1f5f9',
    '--awm-border': '#e2e8f0',
    '--awm-text': '#0f172a',
    '--awm-text-muted': '#64748b',
    '--awm-primary': '#2563eb',
    '--awm-primary-contrast': '#ffffff',
    '--awm-accent': '#3b82f6',
    '--awm-user-bubble-bg': '#2563eb',
    '--awm-user-bubble-text': '#ffffff',
    '--awm-assistant-bubble-bg': '#f1f5f9',
    '--awm-assistant-bubble-text': '#0f172a',
    '--awm-workflow-bg': '#eff6ff',
    '--awm-chip-bg': '#dbeafe',
    '--awm-chip-text': '#1d4ed8',
    '--awm-error': '#dc2626',
    '--awm-shadow': '0 10px 30px rgba(15, 23, 42, 0.08)',
    '--awm-header-bg': '#f8fafc',
  },
};

export function buildAskableWsMultiThemeTokens(
  themeIdInput?: string | null,
  options?: {
    fallback?: AskableWsMultiThemeId;
    spacing?: AskableWsMultiSpacing;
    customVars?: Record<string, string>;
  },
): { themeId: AskableWsMultiThemeId; tokens: AskableWsMultiThemeTokens; spacing: AskableWsMultiSpacing } {
  const themeId = resolveAskableWsMultiThemeId(themeIdInput, options?.fallback ?? 'dashboard');
  const spacing = options?.spacing ?? getSpacingForAskableWsMultiTheme(themeId);
  const tokens: AskableWsMultiThemeTokens = {
    ...SPACING_PRESETS[spacing],
    ...COLOR_PRESETS[themeId],
    ...(options?.customVars || {}),
  };
  return { themeId, tokens, spacing };
}

export function buildAskableWsMultiThemeCss(
  themeIdInput?: string | null,
  options?: {
    fallback?: AskableWsMultiThemeId;
    spacing?: AskableWsMultiSpacing;
    customVars?: Record<string, string>;
    customCss?: string;
  },
): string {
  const { themeId, tokens } = buildAskableWsMultiThemeTokens(themeIdInput, options);
  const varLines = Object.entries(tokens)
    .map(([key, value]) => `  ${key}: ${value};`)
    .join('\n');
  const presetBlock = `.shell[data-awm-theme="${themeId}"] {\n${varLines}\n}`;
  const customBlock = options?.customCss?.trim() ? `\n${options.customCss.trim()}` : '';
  return `${presetBlock}${customBlock}`;
}

export const ASKABLE_WS_MULTI_THEME_OPTIONS: Array<{ id: AskableWsMultiThemeId; label: string }> = [
  { id: 'shadcn', label: 'Shadcn' },
  { id: 'material', label: 'Material' },
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'modern', label: 'Modern' },
  { id: 'custom', label: 'Custom CSS' },
];
