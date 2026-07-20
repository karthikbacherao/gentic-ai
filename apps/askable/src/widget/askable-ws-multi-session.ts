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
  return window.innerWidth < panelBreakpointPx;
}

export function shouldDeferSessionStart(
  layout: AskableWsMultiLayout,
  panelBreakpointPx: number,
  startCollapsed?: boolean,
  options?: ResolveInitialCollapsedOptions,
): boolean {
  return resolveInitialCollapsed(layout, panelBreakpointPx, startCollapsed, options);
}
