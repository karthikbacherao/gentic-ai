/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 */

import { afterEach, describe, expect, it } from 'vitest';

import {
  ASKABLE_APP_MAIN_ID,
  ASKABLE_PANEL_ID,
  ASKABLE_SPLIT_ROOT_ID,
} from '@/widget/askable-ws-multi.types';
import { ensureSplitPaneDom, renderSplitPaneStyles, setSplitPaneColumnExpanded } from '@/widget/askable-ws-multi-split-dom';

describe('ensureSplitPaneDom', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    document.head.querySelector('#askable-ws-multi-split-styles')?.remove();
  });

  it('wraps body children and creates panel column', () => {
    const app = document.createElement('div');
    app.id = 'app-root';
    app.textContent = 'Website';
    document.body.appendChild(app);

    const panel = ensureSplitPaneDom(900);

    expect(panel.id).toBe(ASKABLE_PANEL_ID);
    expect(document.getElementById(ASKABLE_SPLIT_ROOT_ID)).toBeTruthy();
    expect(document.getElementById(ASKABLE_APP_MAIN_ID)?.contains(app)).toBe(true);
    expect(ensureSplitPaneDom(900)).toBe(panel);
  });

  it('scopes fixed app chrome to the left pane via transform containment', () => {
    ensureSplitPaneDom(900);
    renderSplitPaneStyles(900);
    const css = document.getElementById('askable-ws-multi-split-styles')?.textContent || '';
    expect(css).toContain(`#${ASKABLE_APP_MAIN_ID}`);
    expect(css).toContain('transform: translateZ(0)');
    expect(css).toContain('MuiAppBar-root');
  });

  it('uses a fixed transparent overlay for the panel on small screens', () => {
    ensureSplitPaneDom(900);
    renderSplitPaneStyles(900);
    const css = document.getElementById('askable-ws-multi-split-styles')?.textContent || '';
    expect(css).toContain('@media (max-width: 899px)');
    expect(css).toContain('position: fixed !important');
    expect(css).toContain('pointer-events: none !important');
    expect(css).toContain('z-index: 100000 !important');
  });

  it('collapses split column when widget is closed or floating', () => {
    ensureSplitPaneDom(900);
    setSplitPaneColumnExpanded(false, 900);
    const root = document.getElementById(ASKABLE_SPLIT_ROOT_ID);
    expect(root?.getAttribute('data-awm-split-column')).toBe('collapsed');
    const panel = document.getElementById(ASKABLE_PANEL_ID);
    expect(panel?.offsetWidth).toBe(0);
  });
});
