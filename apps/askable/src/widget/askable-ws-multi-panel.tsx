/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 */

import * as React from 'react';
import {
  DEFAULT_PANEL_BREAKPOINT_PX,
  PANEL_TOP_OFFSET_CSS_VAR,
  PANEL_WIDTH_CSS_VAR,
  type AskableWsMultiLayout,
} from './askable-ws-multi.types';
import {
  resolveEffectivePanelLayout,
  isSplitPaneColumnActive,
  readVisualViewportBox,
  resolveFloatingChatFrame,
} from './askable-ws-multi-session';
import { setSplitPaneColumnExpanded } from './askable-ws-multi-split-dom';

type AskableWsMultiPanelShellProps = {
  layout: AskableWsMultiLayout;
  panelBreakpointPx?: number;
  panelTopOffsetPx?: number;
  embedSplit?: boolean;
  collapsed: boolean;
  onToggleCollapse: () => void;
  children: React.ReactNode;
};

const SAFE_BOTTOM = 'env(safe-area-inset-bottom, 0px)';

export function AskableWsMultiPanelShell({
  layout,
  panelBreakpointPx = DEFAULT_PANEL_BREAKPOINT_PX,
  panelTopOffsetPx = 0,
  embedSplit = false,
  collapsed,
  onToggleCollapse,
  children,
}: AskableWsMultiPanelShellProps) {
  const [viewport, setViewport] = React.useState(readVisualViewportBox);

  React.useEffect(() => {
    const sync = () => setViewport(readVisualViewportBox());
    sync();
    const vv = window.visualViewport;
    vv?.addEventListener('resize', sync);
    vv?.addEventListener('scroll', sync);
    window.addEventListener('resize', sync);
    window.addEventListener('orientationchange', sync);
    return () => {
      vv?.removeEventListener('resize', sync);
      vv?.removeEventListener('scroll', sync);
      window.removeEventListener('resize', sync);
      window.removeEventListener('orientationchange', sync);
    };
  }, []);

  const viewportWidth = viewport.width;
  const splitColumnActive = isSplitPaneColumnActive({
    embedSplit,
    layout,
    collapsed,
    viewportWidth,
    panelBreakpointPx,
  });

  const effectiveLayout = resolveEffectivePanelLayout(
    layout,
    viewportWidth,
    panelBreakpointPx,
    splitColumnActive,
  );
  const usePanelSplit = effectiveLayout === 'panel-split';
  const usePanelDock = effectiveLayout === 'panel-dock';
  const useFullScreen = effectiveLayout === 'panel-fullscreen';
  const topOffset = Math.max(0, panelTopOffsetPx);
  const panelOffsetStyle = {
    [PANEL_TOP_OFFSET_CSS_VAR]: `${topOffset}px`,
  } as React.CSSProperties;

  // Pin to the visible visual viewport (avoids iOS 100vh clipping the composer).
  const visibleTop = viewport.offsetTop + topOffset;
  const visibleHeight = Math.max(160, viewport.height - topOffset);
  const flexShellStyle: React.CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    minHeight: 0,
    boxSizing: 'border-box',
  };

  React.useEffect(() => {
    if (!embedSplit) {
      return undefined;
    }
    setSplitPaneColumnExpanded(splitColumnActive, panelBreakpointPx);
    return () => {
      setSplitPaneColumnExpanded(false, panelBreakpointPx);
    };
  }, [embedSplit, splitColumnActive, panelBreakpointPx]);

  React.useEffect(() => {
    if (typeof document === 'undefined' || usePanelSplit) {
      return undefined;
    }
    if (usePanelDock && !collapsed) {
      const dockWidth = Math.min(480, Math.max(320, Math.round(viewportWidth * 0.2)));
      document.body.style.setProperty(PANEL_WIDTH_CSS_VAR, `${dockWidth}px`);
      document.body.style.marginRight = `${dockWidth}px`;
    } else {
      document.body.style.removeProperty(PANEL_WIDTH_CSS_VAR);
      document.body.style.marginRight = '';
    }
    return () => {
      document.body.style.removeProperty(PANEL_WIDTH_CSS_VAR);
      document.body.style.marginRight = '';
    };
  }, [usePanelDock, usePanelSplit, collapsed, viewportWidth]);

  if (collapsed) {
    const fabBottom = `calc(20px + ${SAFE_BOTTOM})`;
    const fabPositionStyle: React.CSSProperties = splitColumnActive
      ? { position: 'absolute', right: 20, bottom: 20, zIndex: 1, pointerEvents: 'auto' }
      : { position: 'fixed', right: 20, bottom: fabBottom, zIndex: 10001, pointerEvents: 'auto' };

    return (
      <div
        style={
          splitColumnActive
            ? { position: 'relative', width: '100%', height: '100%', minHeight: 0, flex: 1 }
            : { width: '100%', height: '100%', pointerEvents: 'none' }
        }
      >
        <button
          type="button"
          className="widget-fab"
          onClick={onToggleCollapse}
          aria-label="Expand widget"
          title="Open Askable assistant"
          style={{
            ...fabPositionStyle,
            width: 46,
            height: 46,
            border: '1px solid var(--awm-border, #d1d5db)',
            borderRadius: 999,
            background: 'var(--awm-primary, #111827)',
            color: 'var(--awm-primary-contrast, #fff)',
            boxShadow: 'var(--awm-shadow, 0 8px 20px rgba(0, 0, 0, 0.18))',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          <span className="widget-fab-icon" aria-hidden="true" style={{ fontSize: 17, lineHeight: 1 }}>
            💬
          </span>
        </button>
      </div>
    );
  }

  const floatingFrame = resolveFloatingChatFrame(viewport.width, viewport.height, panelBreakpointPx);

  const style: React.CSSProperties = usePanelSplit
    ? {
        position: 'relative',
        flex: '1 1 auto',
        width: '100%',
        height: '100%',
        background: 'var(--awm-bg, #fff)',
        pointerEvents: 'auto',
        ...flexShellStyle,
      }
    : usePanelDock
      ? {
          position: 'fixed',
          top: visibleTop,
          right: 0,
          width: `clamp(320px, 20vw, 480px)`,
          height: visibleHeight,
          zIndex: 11000,
          boxShadow: 'none',
          borderLeft: '2px solid var(--awm-border, #e5e7eb)',
          background: 'var(--awm-bg, #fff)',
          pointerEvents: 'auto',
          ...panelOffsetStyle,
          ...flexShellStyle,
        }
      : useFullScreen
        ? {
            position: 'fixed',
            left: viewport.offsetLeft,
            top: visibleTop,
            width: viewport.width,
            height: visibleHeight,
            zIndex: 11000,
            background: 'var(--awm-bg, #fff)',
            pointerEvents: 'auto',
            ...panelOffsetStyle,
            ...flexShellStyle,
          }
        : {
            position: 'fixed',
            bottom: `calc(20px + ${SAFE_BOTTOM})`,
            right: 20,
            width: floatingFrame.width,
            height: floatingFrame.height,
            maxWidth: floatingFrame.maxWidth,
            maxHeight: floatingFrame.maxHeight,
            zIndex: 10000,
            borderRadius: 'var(--awm-radius-lg, 16px)',
            boxShadow: 'var(--awm-shadow, 0 12px 40px rgba(0,0,0,0.18))',
            border: '1px solid var(--awm-border, #e5e7eb)',
            background: 'var(--awm-bg, #fff)',
            pointerEvents: 'auto',
            ...flexShellStyle,
          };

  return (
    <div style={style} data-testid="askable-ws-multi-panel-shell" data-awm-layout={effectiveLayout}>
      {children}
    </div>
  );
}
