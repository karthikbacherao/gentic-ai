/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 */

import { describe, expect, it } from 'vitest';
import {
  resolveEffectivePanelLayout,
  resolveEmbedSplitMode,
  resolveInitialCollapsed,
  isSplitPaneColumnActive,
  resolvePanelDockWidthPx,
} from '@/widget/askable-ws-multi-session';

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
    const originalInnerWidth = window.innerWidth;
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 375 });
    expect(resolveInitialCollapsed('panel', 900, undefined)).toBe(true);
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1200 });
    expect(resolveInitialCollapsed('panel', 900, undefined)).toBe(false);
    expect(resolveInitialCollapsed('panel', 900, false)).toBe(false);
    expect(resolveInitialCollapsed('chat', 375, undefined)).toBe(false);
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalInnerWidth });
  });

  it('keeps operator embed expanded on small screens', () => {
    const originalInnerWidth = window.innerWidth;
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 375 });
    expect(resolveInitialCollapsed('panel', 900, undefined, { operatorEmbed: true })).toBe(false);
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalInnerWidth });
  });

  it('enables split embed when embed or embed container is set', () => {
    expect(resolveEmbedSplitMode({ embed: true })).toBe(true);
    expect(resolveEmbedSplitMode({ embedContainer: '#askable-panel' })).toBe(true);
    expect(resolveEmbedSplitMode({ embed: true, embedContainer: '#askable-panel' })).toBe(true);
    expect(resolveEmbedSplitMode({ embed: false })).toBe(false);
    expect(resolveEmbedSplitMode({ embed: false, embedContainer: '#askable-panel' })).toBe(false);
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
