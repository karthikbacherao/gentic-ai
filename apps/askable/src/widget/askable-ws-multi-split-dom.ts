/**
 * Auto split-pane DOM for script-tag embeds.
 * Wraps existing body content in a left column and appends a right Askable panel column.
 */

import {
  ASKABLE_APP_MAIN_ID,
  ASKABLE_PANEL_ID,
  ASKABLE_SPLIT_ROOT_ID,
  ASKABLE_SPLIT_STYLES_ID,
  DEFAULT_PANEL_BREAKPOINT_PX,
} from './askable-ws-multi.types';

const SPLIT_RESIZE_LISTENER_KEY = '__askableWsMultiSplitResizeBound';

function buildSplitPaneCss(panelBreakpointPx: number): string {
  const mobileMax = panelBreakpointPx - 1;
  const panelWidth = 'var(--awm-split-panel-width, clamp(320px, 20vw, 480px))';

  return `
html:has(#${ASKABLE_SPLIT_ROOT_ID}),
body:has(#${ASKABLE_SPLIT_ROOT_ID}) {
  height: 100%;
  margin: 0;
}
#${ASKABLE_SPLIT_ROOT_ID} {
  display: flex;
  width: 100%;
  min-height: 100vh;
  height: 100vh;
  overflow: hidden;
}
#${ASKABLE_APP_MAIN_ID} {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 100vh;
  height: 100vh;
  overflow: auto;
  position: relative;
  /* Contain position:fixed/sticky app chrome inside the left pane */
  transform: translateZ(0);
  isolation: isolate;
}
#${ASKABLE_APP_MAIN_ID} > #__next,
#${ASKABLE_APP_MAIN_ID} > #root,
#${ASKABLE_APP_MAIN_ID} > #app {
  min-height: 100%;
}
#${ASKABLE_PANEL_ID} {
  flex: 0 0 ${panelWidth};
  width: ${panelWidth};
  min-width: 320px;
  max-width: 480px;
  height: 100vh;
  max-height: 100vh;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
  border-left: 2px solid #e5e7eb;
  background: #fff;
  position: sticky;
  top: 0;
  align-self: flex-start;
}
#${ASKABLE_PANEL_ID} #askable-ws-multi-widget-host {
  flex: 1 1 auto;
  min-height: 0;
  height: 100%;
  width: 100%;
  display: flex;
  flex-direction: column;
}
@media (min-width: ${panelBreakpointPx}px) {
  body:has(#${ASKABLE_SPLIT_ROOT_ID}) .MuiAppBar-root.MuiAppBar-positionFixed,
  body:has(#${ASKABLE_SPLIT_ROOT_ID}) .MuiAppBar-root.MuiAppBar-positionSticky,
  body:has(#${ASKABLE_SPLIT_ROOT_ID}) header.MuiAppBar-root {
    width: calc(100vw - ${panelWidth}) !important;
    max-width: calc(100vw - ${panelWidth}) !important;
  }
}
#${ASKABLE_SPLIT_ROOT_ID}[data-awm-split-column="collapsed"] #${ASKABLE_PANEL_ID} {
  flex: 0 0 0 !important;
  width: 0 !important;
  min-width: 0 !important;
  max-width: 0 !important;
  border: none !important;
  overflow: visible !important;
}
@media (min-width: ${panelBreakpointPx}px) {
  body:has(#${ASKABLE_SPLIT_ROOT_ID}[data-awm-split-column="collapsed"]) .MuiAppBar-root.MuiAppBar-positionFixed,
  body:has(#${ASKABLE_SPLIT_ROOT_ID}[data-awm-split-column="collapsed"]) .MuiAppBar-root.MuiAppBar-positionSticky,
  body:has(#${ASKABLE_SPLIT_ROOT_ID}[data-awm-split-column="collapsed"]) header.MuiAppBar-root {
    width: 100vw !important;
    max-width: 100vw !important;
  }
}
/* Mobile embed: float the panel over the page (FAB + fullscreen). A zero-width
   flex column clips/hides the FAB, so use a transparent fixed overlay instead. */
@media (max-width: ${mobileMax}px) {
  #${ASKABLE_PANEL_ID},
  #${ASKABLE_SPLIT_ROOT_ID}[data-awm-split-column="collapsed"] #${ASKABLE_PANEL_ID},
  #${ASKABLE_SPLIT_ROOT_ID}[data-awm-split-column="expanded"] #${ASKABLE_PANEL_ID} {
    position: fixed !important;
    inset: 0 !important;
    top: 0 !important;
    right: 0 !important;
    bottom: 0 !important;
    left: 0 !important;
    flex: none !important;
    width: 100% !important;
    min-width: 0 !important;
    max-width: none !important;
    height: 100% !important;
    max-height: none !important;
    border: none !important;
    background: transparent !important;
    overflow: visible !important;
    z-index: 100000 !important;
    pointer-events: none !important;
    align-self: auto !important;
  }
  #${ASKABLE_PANEL_ID} #askable-ws-multi-widget-host {
    width: 100% !important;
    height: 100% !important;
    pointer-events: none !important;
    background: transparent !important;
  }
}
`;
}

export function renderSplitPaneStyles(panelBreakpointPx = DEFAULT_PANEL_BREAKPOINT_PX): void {
  if (typeof document === 'undefined') {
    return;
  }
  let style = document.getElementById(ASKABLE_SPLIT_STYLES_ID);
  if (!(style instanceof HTMLStyleElement)) {
    style = document.createElement('style');
    style.id = ASKABLE_SPLIT_STYLES_ID;
    document.head.appendChild(style);
  }
  style.textContent = buildSplitPaneCss(panelBreakpointPx);
}

export function syncSplitPaneCssVars(): void {
  if (typeof document === 'undefined') {
    return;
  }
  const panel = document.getElementById(ASKABLE_PANEL_ID);
  if (!(panel instanceof HTMLElement)) {
    return;
  }
  document.documentElement.style.setProperty('--awm-split-panel-width', `${panel.offsetWidth}px`);
}

export function bindSplitPaneResizeSync(panelBreakpointPx = DEFAULT_PANEL_BREAKPOINT_PX): void {
  if (typeof window === 'undefined') {
    return;
  }
  const win = window as Window & { [SPLIT_RESIZE_LISTENER_KEY]?: boolean };
  if (win[SPLIT_RESIZE_LISTENER_KEY]) {
    syncSplitPaneCssVars();
    return;
  }
  win[SPLIT_RESIZE_LISTENER_KEY] = true;
  const onResize = () => {
    renderSplitPaneStyles(panelBreakpointPx);
    syncSplitPaneCssVars();
  };
  window.addEventListener('resize', onResize);
  syncSplitPaneCssVars();
}

export function setSplitPaneColumnExpanded(
  expanded: boolean,
  panelBreakpointPx = DEFAULT_PANEL_BREAKPOINT_PX,
): void {
  if (typeof document === 'undefined') {
    return;
  }
  const root = document.getElementById(ASKABLE_SPLIT_ROOT_ID);
  if (!(root instanceof HTMLElement)) {
    return;
  }
  root.dataset.awmSplitColumn = expanded ? 'expanded' : 'collapsed';
  if (expanded) {
    syncSplitPaneCssVars();
  } else {
    document.documentElement.style.setProperty('--awm-split-panel-width', '0px');
  }
  renderSplitPaneStyles(panelBreakpointPx);
}

/** Idempotent: returns the Askable panel column, creating the split layout if needed. */
export function ensureSplitPaneDom(panelBreakpointPx = DEFAULT_PANEL_BREAKPOINT_PX): HTMLElement {
  renderSplitPaneStyles(panelBreakpointPx);

  const existingPanel = document.getElementById(ASKABLE_PANEL_ID);
  if (existingPanel instanceof HTMLElement) {
    bindSplitPaneResizeSync(panelBreakpointPx);
    return existingPanel;
  }

  const splitRoot = document.createElement('div');
  splitRoot.id = ASKABLE_SPLIT_ROOT_ID;

  const appMain = document.createElement('div');
  appMain.id = ASKABLE_APP_MAIN_ID;

  const panel = document.createElement('div');
  panel.id = ASKABLE_PANEL_ID;

  for (const child of [...document.body.children]) {
    if (child.tagName === 'SCRIPT') {
      continue;
    }
    if (child instanceof HTMLElement && child.id === ASKABLE_SPLIT_ROOT_ID) {
      continue;
    }
    appMain.appendChild(child);
  }

  splitRoot.appendChild(appMain);
  splitRoot.appendChild(panel);
  splitRoot.dataset.awmSplitColumn = 'expanded';
  document.body.appendChild(splitRoot);

  if (!document.body.style.margin) {
    document.body.style.margin = '0';
  }

  bindSplitPaneResizeSync(panelBreakpointPx);
  return panel;
}

export function applySplitEmbedHostStyles(host: HTMLElement): void {
  host.style.cssText = `
    position: relative;
    display: flex;
    flex-direction: column;
    flex: 1 1 auto;
    min-height: 0;
    width: 100%;
    height: 100%;
  `;
}

export function applySplitEmbedMountPointStyles(mountPoint: HTMLElement): void {
  mountPoint.style.cssText = `
    flex: 1 1 auto;
    min-height: 0;
    height: 100%;
    width: 100%;
    display: flex;
    flex-direction: column;
  `;
}

/** @deprecated Use renderSplitPaneStyles */
export function ensureSplitPaneStyles(panelBreakpointPx = DEFAULT_PANEL_BREAKPOINT_PX): void {
  renderSplitPaneStyles(panelBreakpointPx);
}
