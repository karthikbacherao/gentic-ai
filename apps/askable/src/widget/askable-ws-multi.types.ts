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
  /** Fixed top offset (px) so panel dock clears host app bars. Script: data-panel-top-offset */
  panelTopOffsetPx?: number;
  /** When true, panel layout starts as FAB only (auto on small screens unless overridden). */
  startCollapsed?: boolean;
  /** Theme id aligned with @repo/themes AppTheme: shadcn | material | dashboard | modern | custom */
  themeId?: string;
  /** Operator-provided CSS overrides (dashboard settings customCss pattern) */
  customCss?: string;
  /** Optional CSS variable overrides for custom theme */
  customThemeVars?: Record<string, string>;
  position?: 'bottom-right' | 'bottom-left';
  /**
   * When true, restructures body into left app + right Askable panel columns.
   * Script: data-embed="true" (no host layout changes required).
   */
  embed?: boolean;
  /** Optional override for the panel column selector; default is auto-created #askable-ws-multi-panel. */
  embedContainer?: string;
  /** Dashboard / operator preview — immediate session, no mobile FAB deferral. */
  operatorEmbed?: boolean;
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
export const PANEL_TOP_OFFSET_CSS_VAR = '--awm-panel-top';
export const LAYOUT_STORAGE_KEY = 'askable-ws-multi-layout';

/** Auto split-pane DOM ids (created when data-embed="true"). */
export const ASKABLE_SPLIT_ROOT_ID = 'askable-ws-multi-split-root';
export const ASKABLE_APP_MAIN_ID = 'askable-ws-multi-app-main';
export const ASKABLE_PANEL_ID = 'askable-ws-multi-panel';
export const ASKABLE_SPLIT_STYLES_ID = 'askable-ws-multi-split-styles';
export const ASKABLE_SPLIT_PANEL_SELECTOR = `#${ASKABLE_PANEL_ID}`;

export const PANEL_WIDTH = {
  minPx: 320,
  maxPx: 480,
  vw: 20,
} as const;

export const CHAT_LAYOUT_SIZE = {
  widthPx: 380,
  heightPx: 560,
} as const;
