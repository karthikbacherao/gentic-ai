/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 */

import { describe, expect, it } from 'vitest';
import {
  resolveActiveEmbedSplit,
  resolveEffectivePanelLayout,
  resolveEmbedSplitMode,
  resolveFloatingChatFrame,
  resolveInitialCollapsed,
  isSplitPaneColumnActive,
  resolvePanelDockWidthPx,
  shouldSkipAutoSplitPaneDom,
} from '@/widget/askable-ws-multi-session';

function setViewportWidth(width: number): () => void {
  const originalInnerWidth = window.innerWidth;
  const originalMatchMedia = window.matchMedia;
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
  window.matchMedia = ((query: string) => {
    const maxMatch = /max-width:\s*(\d+)px/.exec(query);
    const minMatch = /min-width:\s*(\d+)px/.exec(query);
    let matches = false;
    if (maxMatch) {
      matches = width <= Number(maxMatch[1]);
    } else if (minMatch) {
      matches = width >= Number(minMatch[1]);
    }
    return {
      matches,
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    } as MediaQueryList;
  }) as typeof window.matchMedia;
  return () => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalInnerWidth });
    window.matchMedia = originalMatchMedia;
  };
}

describe('askable-ws-multi layout (P2-U07)', () => {
  it('uses panel dock on large screens', () => {
    expect(resolveEffectivePanelLayout('panel', 1024, 900)).toBe('panel-dock');
    expect(resolveEffectivePanelLayout('panel', 1024, 900, true)).toBe('panel-split');
    expect(resolvePanelDockWidthPx(2400)).toBe(480);
    expect(resolvePanelDockWidthPx(1024)).toBe(320);
  });

  it('uses full-screen panel on small screens', () => {
    expect(resolveEffectivePanelLayout('panel', 375, 900)).toBe('panel-fullscreen');
  });

  it('uses chat floating layout when requested', () => {
    expect(resolveEffectivePanelLayout('chat', 1280, 900)).toBe('chat-floating');
  });

  it('starts panel layout collapsed on small screens by default', () => {
    const restoreNarrow = setViewportWidth(375);
    expect(resolveInitialCollapsed('panel', 900, undefined)).toBe(true);
    restoreNarrow();
    const restoreWide = setViewportWidth(1200);
    expect(resolveInitialCollapsed('panel', 900, undefined)).toBe(false);
    expect(resolveInitialCollapsed('panel', 900, false)).toBe(false);
    expect(resolveInitialCollapsed('chat', 375, undefined)).toBe(false);
    restoreWide();
  });

  it('keeps operator embed expanded on small screens', () => {
    const restore = setViewportWidth(375);
    expect(resolveInitialCollapsed('panel', 900, undefined, { operatorEmbed: true })).toBe(false);
    restore();
  });

  it('enables split embed when embed or embed container is set', () => {
    expect(resolveEmbedSplitMode({ embed: true })).toBe(true);
    expect(resolveEmbedSplitMode({ embedContainer: '#askable-panel' })).toBe(true);
    expect(resolveEmbedSplitMode({ embed: true, embedContainer: '#askable-panel' })).toBe(true);
    expect(resolveEmbedSplitMode({ embed: false })).toBe(false);
    expect(resolveEmbedSplitMode({ embed: false, embedContainer: '#askable-panel' })).toBe(false);
  });

  it('skips auto split on narrow viewports (option 1 mobile FAB)', () => {
    const restore = setViewportWidth(375);
    expect(resolveActiveEmbedSplit({ embed: true, panelBreakpointPx: 900 })).toBe(false);
    expect(shouldSkipAutoSplitPaneDom({ embed: true, panelBreakpointPx: 900 })).toBe(true);
    // Custom operator container still uses embed split on mobile.
    expect(
      resolveActiveEmbedSplit({
        embed: true,
        embedContainer: '#askable-panel',
        panelBreakpointPx: 900,
      }),
    ).toBe(true);
    expect(
      shouldSkipAutoSplitPaneDom({
        embed: true,
        embedContainer: '#askable-panel',
        panelBreakpointPx: 900,
      }),
    ).toBe(false);
    restore();
  });

  it('keeps auto split on wide viewports when embed is true', () => {
    const restore = setViewportWidth(1200);
    expect(resolveActiveEmbedSplit({ embed: true, panelBreakpointPx: 900 })).toBe(true);
    expect(shouldSkipAutoSplitPaneDom({ embed: true, panelBreakpointPx: 900 })).toBe(false);
    restore();
  });

  it('sizes floating chat to ~75% width on small screens', () => {
    expect(resolveFloatingChatFrame(390, 700, 900)).toEqual({
      width: 293,
      maxWidth: 293,
      height: 490,
      maxHeight: 560,
    });
    expect(resolveFloatingChatFrame(1280, 900, 900)).toEqual({
      width: 380,
      maxWidth: 640,
      height: 560,
      maxHeight: 720,
    });
  });

  it('activates split column only for expanded panel on large screens', () => {
    expect(
      isSplitPaneColumnActive({
        embedSplit: true,
        layout: 'panel',
        collapsed: false,
        viewportWidth: 1200,
        panelBreakpointPx: 900,
      }),
    ).toBe(true);
    expect(
      isSplitPaneColumnActive({
        embedSplit: true,
        layout: 'panel',
        collapsed: true,
        viewportWidth: 1200,
        panelBreakpointPx: 900,
      }),
    ).toBe(false);
    expect(
      isSplitPaneColumnActive({
        embedSplit: true,
        layout: 'chat',
        collapsed: false,
        viewportWidth: 1200,
        panelBreakpointPx: 900,
      }),
    ).toBe(false);
  });
});
