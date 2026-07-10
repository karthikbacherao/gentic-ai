/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 */

export type AskableWsMultiLayout = 'panel' | 'chat';

export type AskableWsMultiInteractionMode = 'text' | 'voice';

export type AskableWsMultiWidgetConfig = {
  siteId: string;
  apiBaseUrl?: string;
  sessionEndpoint?: string;
  sessionMintHeaders?: Record<string, string>;
  language?: string;
  layout?: AskableWsMultiLayout;
  defaultInteractionMode?: AskableWsMultiInteractionMode;
  enableAttachments?: boolean;
  enableWorkflowStatus?: boolean;
  enableLiveVideo?: boolean;
  panelBreakpointPx?: number;
  /** Theme id aligned with @repo/themes AppTheme: shadcn | material | dashboard | modern | custom */
  themeId?: string;
  /** Operator-provided CSS overrides (dashboard settings customCss pattern) */
  customCss?: string;
  /** Optional CSS variable overrides for custom theme */
  customThemeVars?: Record<string, string>;
  position?: 'bottom-right' | 'bottom-left';
  embed?: boolean;
  embedContainer?: string;
  scriptElement?: HTMLScriptElement | null;
  wsUrl?: string;
  sessionId?: string;
};

export type AskableWsMultiSessionResponse = {
  wsUrl: string;
  sessionId: string;
  qualifier?: string;
  mode?: string;
  widgetType?: string;
};

export const DEFAULT_PANEL_BREAKPOINT_PX = 900;
export const PANEL_WIDTH_CSS_VAR = '--askable-multi-panel-width';
export const LAYOUT_STORAGE_KEY = 'askable-ws-multi-layout';

export const PANEL_WIDTH = {
  minPx: 320,
  maxPx: 480,
  vw: 20,
} as const;

export const CHAT_LAYOUT_SIZE = {
  widthPx: 380,
  heightPx: 560,
} as const;
