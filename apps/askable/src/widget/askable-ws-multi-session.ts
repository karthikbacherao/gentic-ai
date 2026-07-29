/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 */

export {
  buildSessionRequestBody,
  createAskableWsMultiSession,
  readAskableWsMultiSessionMintRuntime,
  resolveSessionMintUrl,
  type AskableWsMultiInteractionMode as SessionMintInteractionMode,
  type AskableWsMultiSessionMintRuntime,
  type AskableWsMultiSessionResponse,
} from '@repo/lib/widget/askable-ws-multi-session-mint';

import type { AskableWsMultiLayout, AskableWsMultiInteractionMode } from './askable-ws-multi.types';
import { DEFAULT_PANEL_BREAKPOINT_PX } from './askable-ws-multi.types';

export async function generateWidgetFingerprint(): Promise<string> {
  const components: string[] = [];
  if (typeof navigator !== 'undefined') {
    components.push(navigator.userAgent);
  }
  try {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.textBaseline = 'top';
      ctx.font = '14px Arial';
      ctx.fillText('Askable WS Multi Fingerprint', 2, 2);
      components.push(canvas.toDataURL().substring(0, 100));
    }
  } catch {
    // ignore
  }
  if (typeof screen !== 'undefined') {
    components.push(`${screen.width}x${screen.height}`);
    components.push(`${screen.colorDepth}`);
  }
  if (typeof Intl !== 'undefined') {
    components.push(Intl.DateTimeFormat().resolvedOptions().timeZone);
  }
  const combined = components.join('|');
  let hash = 0;
  for (let i = 0; i < combined.length; i++) {
    const char = combined.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(36);
}

export function resolveLayoutPreference(
  requested: AskableWsMultiLayout | undefined,
  stored: AskableWsMultiLayout | null,
): AskableWsMultiLayout {
  return stored || requested || 'panel';
}

export function readStoredLayout(): AskableWsMultiLayout | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const value = window.localStorage.getItem('askable-ws-multi-layout');
  return value === 'chat' || value === 'panel' ? value : null;
}

export function writeStoredLayout(layout: AskableWsMultiLayout): void {
  if (typeof window === 'undefined') {
    return;
  }
  window.localStorage.setItem('askable-ws-multi-layout', layout);
}

export type AskableWsMultiEffectiveLayout =
  | 'panel-dock'
  | 'panel-split'
  | 'panel-fullscreen'
  | 'chat-floating';

export type AskableVisualViewportBox = {
  width: number;
  height: number;
  offsetTop: number;
  offsetLeft: number;
};

/** Visible viewport box — prefer visualViewport (iOS Safari URL bar / keyboard safe). */
export function readVisualViewportBox(): AskableVisualViewportBox {
  if (typeof window === 'undefined') {
    return { width: 1200, height: 800, offsetTop: 0, offsetLeft: 0 };
  }
  const vv = window.visualViewport;
  if (vv && vv.width > 0 && vv.height > 0) {
    return {
      width: Math.round(vv.width),
      height: Math.round(vv.height),
      offsetTop: Math.round(vv.offsetTop),
      offsetLeft: Math.round(vv.offsetLeft),
    };
  }
  return {
    width: window.innerWidth,
    height: window.innerHeight,
    offsetTop: 0,
    offsetLeft: 0,
  };
}

/** Prefer matchMedia; falls back to innerWidth / visualViewport (more reliable on iOS). */
export function isNarrowViewport(panelBreakpointPx = DEFAULT_PANEL_BREAKPOINT_PX): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  const mobileMax = panelBreakpointPx - 1;
  try {
    if (window.matchMedia(`(max-width: ${mobileMax}px)`).matches) {
      return true;
    }
  } catch {
    // ignore
  }
  return readVisualViewportBox().width < panelBreakpointPx;
}

/** Floating chat frame; ~75% viewport width on small screens. */
export function resolveFloatingChatFrame(
  viewportWidth: number,
  viewportHeight: number,
  panelBreakpointPx = DEFAULT_PANEL_BREAKPOINT_PX,
): { width: number; height: number; maxWidth: number; maxHeight: number } {
  if (viewportWidth < panelBreakpointPx) {
    const width = Math.round(viewportWidth * 0.75);
    const maxHeight = Math.round(viewportHeight * 0.8);
    return {
      width,
      maxWidth: width,
      height: Math.min(560, Math.round(viewportHeight * 0.7)),
      maxHeight,
    };
  }
  return {
    width: 380,
    maxWidth: Math.round(viewportWidth * 0.5),
    height: 560,
    maxHeight: Math.round(viewportHeight * 0.8),
  };
}

/**
 * Whether the script/config requests split-pane embed (ignores viewport).
 * Use {@link resolveActiveEmbedSplit} for mount/React — that skips auto-split on mobile.
 */
export function resolveEmbedSplitMode(config: {
  embed?: boolean;
  embedContainer?: string;
}): boolean {
  if (config.embed === false) {
    return false;
  }
  if (config.embed === true) {
    return true;
  }
  if (config.embedContainer && config.embedContainer !== 'auto') {
    return true;
  }
  return false;
}

/**
 * Option 1 mobile fix: do not use auto-created split DOM on narrow viewports.
 * Custom embedContainer (dashboard operator) still counts as active embed split.
 */
export function resolveActiveEmbedSplit(config: {
  embed?: boolean;
  embedContainer?: string;
  panelBreakpointPx?: number;
}): boolean {
  if (!resolveEmbedSplitMode(config)) {
    return false;
  }
  if (config.embedContainer && config.embedContainer !== 'auto') {
    return true;
  }
  const breakpointPx = config.panelBreakpointPx ?? DEFAULT_PANEL_BREAKPOINT_PX;
  return !isNarrowViewport(breakpointPx);
}

/** True when config wants embed but we must skip ensureSplitPaneDom (mobile auto-embed). */
export function shouldSkipAutoSplitPaneDom(config: {
  embed?: boolean;
  embedContainer?: string;
  panelBreakpointPx?: number;
}): boolean {
  if (!resolveEmbedSplitMode(config)) {
    return false;
  }
  if (config.embedContainer && config.embedContainer !== 'auto') {
    return false;
  }
  return isNarrowViewport(config.panelBreakpointPx ?? DEFAULT_PANEL_BREAKPOINT_PX);
}

export function resolveEffectivePanelLayout(
  layout: AskableWsMultiLayout,
  viewportWidth: number,
  breakpointPx: number,
  embedSplit = false,
): AskableWsMultiEffectiveLayout {
  if (layout === 'chat') {
    return 'chat-floating';
  }
  if (viewportWidth >= breakpointPx) {
    return embedSplit ? 'panel-split' : 'panel-dock';
  }
  return 'panel-fullscreen';
}

/** Split column is visible only for expanded panel layout on large screens. */
export function isSplitPaneColumnActive(params: {
  embedSplit: boolean;
  layout: AskableWsMultiLayout;
  collapsed: boolean;
  viewportWidth: number;
  panelBreakpointPx: number;
}): boolean {
  return (
    params.embedSplit &&
    params.layout === 'panel' &&
    !params.collapsed &&
    params.viewportWidth >= params.panelBreakpointPx
  );
}

export function resolvePanelDockWidthPx(viewportWidth: number): number {
  const vwWidth = Math.round(viewportWidth * 0.2);
  return Math.min(480, Math.max(320, vwWidth));
}

export type ResolveInitialCollapsedOptions = {
  /** Dashboard / operator embeds always start expanded with an active session. */
  operatorEmbed?: boolean;
};

/** Panel layout on narrow viewports starts collapsed (FAB) unless explicitly overridden. */
export function resolveInitialCollapsed(
  layout: AskableWsMultiLayout,
  panelBreakpointPx: number,
  startCollapsed?: boolean,
  options?: ResolveInitialCollapsedOptions,
): boolean {
  if (startCollapsed === true) {
    return true;
  }
  if (startCollapsed === false || options?.operatorEmbed) {
    return false;
  }
  if (layout !== 'panel') {
    return false;
  }
  if (typeof window === 'undefined') {
    return false;
  }
  return isNarrowViewport(panelBreakpointPx);
}

export function shouldDeferSessionStart(
  layout: AskableWsMultiLayout,
  panelBreakpointPx: number,
  startCollapsed?: boolean,
  options?: ResolveInitialCollapsedOptions,
): boolean {
  return resolveInitialCollapsed(layout, panelBreakpointPx, startCollapsed, options);
}
