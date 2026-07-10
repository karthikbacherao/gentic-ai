/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 */

import * as React from 'react';
import {
  DEFAULT_PANEL_BREAKPOINT_PX,
  PANEL_WIDTH_CSS_VAR,
  type AskableWsMultiLayout,
} from './askable-ws-multi.types';
import { resolvePanelDockWidthPx } from './askable-ws-multi-session';

type AskableWsMultiPanelShellProps = {
  layout: AskableWsMultiLayout;
  panelBreakpointPx?: number;
  collapsed: boolean;
  onToggleCollapse: () => void;
  children: React.ReactNode;
};

export function AskableWsMultiPanelShell({
  layout,
  panelBreakpointPx = DEFAULT_PANEL_BREAKPOINT_PX,
  collapsed,
  onToggleCollapse,
  children,
}: AskableWsMultiPanelShellProps) {
  const [viewportWidth, setViewportWidth] = React.useState(
    typeof window !== 'undefined' ? window.innerWidth : 1200,
  );

  React.useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const isLargeScreen = viewportWidth >= panelBreakpointPx;
  const dockWidth = resolvePanelDockWidthPx(viewportWidth);
  const usePanelDock = layout === 'panel' && isLargeScreen;
  const useFullScreen = layout === 'panel' && !isLargeScreen;

  React.useEffect(() => {
    if (typeof document === 'undefined') {
      return undefined;
    }
    if (usePanelDock && !collapsed) {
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
  }, [usePanelDock, collapsed, dockWidth]);

  if (collapsed) {
    return (
      <button
        type="button"
        className="widget-fab"
        onClick={onToggleCollapse}
        aria-label="Expand widget"
        title="Open Askable assistant"
        style={{
          position: 'fixed',
          right: 20,
          bottom: 20,
          zIndex: 10001,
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
    );
  }

  const style: React.CSSProperties = usePanelDock
    ? {
        position: 'fixed',
        top: 0,
        right: 0,
        width: `clamp(320px, 20vw, 480px)`,
        height: '100vh',
        zIndex: 10000,
        boxShadow: 'none',
        borderLeft: '2px solid var(--awm-border, #e5e7eb)',
        background: 'var(--awm-bg, #fff)',
      }
    : useFullScreen
      ? {
          position: 'fixed',
          inset: 0,
          zIndex: 10000,
          background: 'var(--awm-bg, #fff)',
        }
      : {
          position: 'fixed',
          bottom: 20,
          right: 20,
          width: 380,
          height: 560,
          maxWidth: '50vw',
          maxHeight: '80vh',
          zIndex: 10000,
          borderRadius: 'var(--awm-radius-lg, 16px)',
          overflow: 'hidden',
          boxShadow: 'var(--awm-shadow, 0 12px 40px rgba(0,0,0,0.18))',
          border: '1px solid var(--awm-border, #e5e7eb)',
          background: 'var(--awm-bg, #fff)',
        };

  return (
    <div style={style} data-testid="askable-ws-multi-panel-shell">
      {children}
    </div>
  );
}
