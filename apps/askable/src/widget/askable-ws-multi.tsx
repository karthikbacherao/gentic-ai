/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 */

'use client';

import * as React from 'react';
import { useAskableWsMulti } from '@repo/lib/hooks/useAskableWsMulti';
import { askableWsMultiWidgetCms } from '@/cms/askable-ws-multi-widget';
import { AskableWsMultiComposer } from './askable-ws-multi-composer';
import { AskableWsMultiLiveVideoPanel } from './askable-ws-multi-live-video';
import { buildAttachmentChunkMessages } from './askable-ws-multi-attachments';
import { AskableWsMultiVoicePane } from './askable-ws-multi-voice-pane';
import { AskableWsMultiPanelShell } from './askable-ws-multi-panel';
import { useAskableWsMultiThemeStyle } from './askable-ws-multi-theme';
import {
  createAskableWsMultiSession,
  generateWidgetFingerprint,
  readStoredLayout,
  resolveInitialCollapsed,
  resolveEmbedSplitMode,
  resolveActiveEmbedSplit,
  shouldDeferSessionStart,
  writeStoredLayout,
} from './askable-ws-multi-session';
import { AskableWsMultiHeaderToggles } from './askable-ws-multi-header-toggles';
import { AskableWsMultiTranscript } from './askable-ws-multi-transcript';
import { AskableWsMultiWorkflowStatusPanel } from './askable-ws-multi-workflow-status';
import {
  DEFAULT_PANEL_BREAKPOINT_PX,
  ASKABLE_PANEL_ID,
  type AskableWsMultiInteractionMode,
  type AskableWsMultiLayout,
  type AskableWsMultiWidgetConfig,
} from './askable-ws-multi.types';
import { ensureSplitPaneDom, applySplitEmbedHostStyles, applySplitEmbedMountPointStyles } from './askable-ws-multi-split-dom';

export type AskableWSMultiWidgetProps = {
  siteId: string;
  apiBaseUrl?: string;
  language?: string;
  layout?: AskableWsMultiLayout;
  defaultInteractionMode?: AskableWsMultiInteractionMode;
  enableAttachments?: boolean;
  enableWorkflowStatus?: boolean;
  enableLiveVideo?: boolean;
  panelBreakpointPx?: number;
  panelTopOffsetPx?: number;
  startCollapsed?: boolean;
  themeId?: string;
  customCss?: string;
  customThemeVars?: Record<string, string>;
  wsUrl?: string;
  sessionId?: string;
  fingerprint?: string;
  playgroundExtras?: Record<string, unknown>;
  sessionEndpoint?: string;
  sessionMintHeaders?: Record<string, string>;
  e2eMockTransport?: boolean;
  e2eSeedWorkflowStatus?: {
    workflowId: string;
    status: string;
    message?: string;
    progress?: number;
  };
  /** Split-pane embed: mount inline in embedContainer instead of fixed overlay. */
  embed?: boolean;
  embedContainer?: string;
  /** Dashboard operator preview — skip mobile FAB deferral. */
  operatorEmbed?: boolean;
  onSessionChange?: (session: { wsUrl: string; sessionId: string; qualifier?: string }) => void;
  onLayoutChange?: (layout: AskableWsMultiLayout) => void;
  onInteractionModeChange?: (mode: AskableWsMultiInteractionMode) => void;
  onThemeChange?: (themeId: string) => void;
  /** Bubble voice-pane mic controls to host (e.g. dashboard playground Start voice). */
  onMicApiReady?: (api: { handleMicClick: () => void; disconnect: () => void }) => void;
  onVoiceStateChange?: (state: {
    isRecording: boolean;
    isSpeaking: boolean;
    isConnected: boolean;
    displayState: string;
  } | null) => void;
  /**
   * When set, switch into this interaction mode (and mint a matching session).
   * Used by playground "Start voice" while preview surface is ws-multi.
   */
  requestInteractionMode?: AskableWsMultiInteractionMode | null;
};

function statusLabel(
  status: string,
  isStreaming: boolean,
  sessionLifecycle?: string,
): string {
  if (sessionLifecycle === 'idle') {
    return 'Paused — send a message to continue';
  }
  if (sessionLifecycle === 'ended') {
    return 'Session ended';
  }
  if (isStreaming) {
    return 'Agent is responding…';
  }
  switch (status) {
    case 'connecting':
      return 'Connecting…';
    case 'open':
      return 'Connected';
    case 'error':
      return 'Connection error';
    case 'closed':
      return 'Disconnected';
    default:
      return 'Ready';
  }
}

export function AskableWSMultiWidget(props: AskableWSMultiWidgetProps) {
  const cms = askableWsMultiWidgetCms;
  const initialLayout = props.layout || readStoredLayout() || cms.defaultLayout;
  const panelBreakpointPx = props.panelBreakpointPx ?? cms.panelBreakpointPx ?? DEFAULT_PANEL_BREAKPOINT_PX;
  const [layout, setLayout] = React.useState<AskableWsMultiLayout>(initialLayout);
  const [interactionMode, setInteractionMode] = React.useState<AskableWsMultiInteractionMode>(
    props.defaultInteractionMode || cms.defaultInteractionMode,
  );
  const embedSplit = resolveActiveEmbedSplit({
    embed: props.embed,
    embedContainer: props.embedContainer,
    panelBreakpointPx,
  });
  const [collapsed, setCollapsed] = React.useState(() =>
    resolveInitialCollapsed(initialLayout, panelBreakpointPx, props.startCollapsed, {
      operatorEmbed: props.operatorEmbed,
    }),
  );
  const [sessionError, setSessionError] = React.useState<string | null>(null);
  const [session, setSession] = React.useState<{ wsUrl: string; sessionId: string } | null>(
    props.wsUrl && props.sessionId ? { wsUrl: props.wsUrl, sessionId: props.sessionId } : null,
  );
  const [bootstrapping, setBootstrapping] = React.useState(false);
  const fingerprintRef = React.useRef<string | null>(props.fingerprint || null);

  React.useEffect(() => {
    if (props.wsUrl && props.sessionId) {
      setSession({ wsUrl: props.wsUrl, sessionId: props.sessionId });
    }
  }, [props.wsUrl, props.sessionId]);

  const enableAttachments = props.enableAttachments ?? cms.features.enableAttachments;
  const enableWorkflowStatus = props.enableWorkflowStatus ?? cms.features.enableWorkflowStatus;
  const enableLiveVideo = props.enableLiveVideo ?? cms.features.enableLiveVideo;
  const enableModeToggle = cms.features.enableModeToggle;
  const enableLayoutToggle = cms.features.enableLayoutToggle;
  const panelTopOffsetPx = props.panelTopOffsetPx ?? 0;
  const resolvedThemeId = props.themeId ?? cms.defaultThemeId;
  const { themeId: activeThemeId, css: themeCss } = useAskableWsMultiThemeStyle({
    themeId: resolvedThemeId,
    customCss: props.customCss,
    customThemeVars: props.customThemeVars,
  });

  const textSessionActive = interactionMode === 'text' && !!session;
  const {
    status,
    sessionLifecycle,
    messages,
    workflows,
    liveVideo,
    isStreaming,
    isConnected,
    canSend,
    lastError,
    sendText,
    sendAttachmentChunk,
    sendVideoStreamStart,
    sendVideoFrame,
    sendVideoStreamEnd,
    disconnect,
    resetConversation,
  } = useAskableWsMulti({
    wsUrl: textSessionActive ? session?.wsUrl || null : null,
    sessionId: session?.sessionId,
    enabled: textSessionActive,
    e2eMockTransport: props.e2eMockTransport,
    e2eSeedWorkflowStatus: props.e2eSeedWorkflowStatus,
  });

  const ensureFingerprint = React.useCallback(async () => {
    if (fingerprintRef.current) {
      return fingerprintRef.current;
    }
    const fp = await generateWidgetFingerprint();
    fingerprintRef.current = fp;
    return fp;
  }, []);

  const startSession = React.useCallback(
    async (mode: AskableWsMultiInteractionMode) => {
      setBootstrapping(true);
      setSessionError(null);
      disconnect();
      resetConversation();
      try {
        const fingerprint = await ensureFingerprint();
        const data = await createAskableWsMultiSession({
          siteId: props.siteId,
          apiBaseUrl: props.apiBaseUrl || '',
          sessionEndpoint: props.sessionEndpoint,
          sessionMintHeaders: props.sessionMintHeaders,
          language: props.language,
          fingerprint,
          interactionMode: mode,
          layout,
          playgroundExtras: props.playgroundExtras,
        });
        const next = { wsUrl: data.wsUrl, sessionId: data.sessionId };
        setSession(next);
        props.onSessionChange?.({ ...next, qualifier: data.qualifier });
      } catch (error) {
        setSession(null);
        setSessionError(error instanceof Error ? error.message : 'Failed to start session');
      } finally {
        setBootstrapping(false);
      }
    },
    [
      disconnect,
      ensureFingerprint,
      layout,
      props.apiBaseUrl,
      props.language,
      props.onSessionChange,
      props.playgroundExtras,
      props.sessionEndpoint,
      props.sessionMintHeaders,
      props.siteId,
      resetConversation,
    ],
  );

  React.useEffect(() => {
    if (collapsed) {
      return;
    }
    if (props.wsUrl || session || bootstrapping) {
      return;
    }
    void startSession(interactionMode);
  }, [collapsed, props.wsUrl, session, bootstrapping, interactionMode, startSession]);

  const handleToggleCollapse = () => {
    setCollapsed((value) => {
      const next = !value;
      if (!next && !session && !props.wsUrl && !bootstrapping) {
        void startSession(interactionMode);
      }
      return next;
    });
  };

  const handleLayoutToggle = (next: AskableWsMultiLayout) => {
    setLayout(next);
    writeStoredLayout(next);
    props.onLayoutChange?.(next);
  };

  const onInteractionModeChange = props.onInteractionModeChange;
  const handleModeToggle = React.useCallback(
    async (next: AskableWsMultiInteractionMode) => {
      if (next === interactionMode) {
        return;
      }
      setInteractionMode(next);
      onInteractionModeChange?.(next);
      setSession(null);
      await startSession(next);
    },
    [interactionMode, onInteractionModeChange, startSession],
  );

  React.useEffect(() => {
    const requested = props.requestInteractionMode;
    if (!requested || requested === interactionMode || bootstrapping) {
      return;
    }
    void handleModeToggle(requested);
  }, [props.requestInteractionMode, interactionMode, bootstrapping, handleModeToggle]);

  const shell = (
    <>
      <style>{themeCss}</style>
      <div className="shell" data-awm-theme={activeThemeId}>
      <div className="header">
        <div className="header-title">{cms.title}</div>
        <div className="header-actions">
          <AskableWsMultiHeaderToggles
            interactionMode={interactionMode}
            layout={layout}
            bootstrapping={bootstrapping}
            enableModeToggle={enableModeToggle}
            enableLayoutToggle={enableLayoutToggle}
            onInteractionModeChange={(mode) => void handleModeToggle(mode)}
            onLayoutChange={handleLayoutToggle}
          />
          <button
            type="button"
            className="header-close-btn"
            onClick={() => setCollapsed(true)}
            aria-label="Collapse widget"
            title="Collapse"
          >
            ×
          </button>
        </div>
      </div>

      <div className="body">
        {interactionMode === 'text' ? (
          <>
            <AskableWsMultiTranscript messages={messages} isStreaming={isStreaming} />
            <AskableWsMultiWorkflowStatusPanel
              workflows={workflows}
              enabled={enableWorkflowStatus}
            />
            <AskableWsMultiLiveVideoPanel
              enabled={enableLiveVideo}
              disabled={!isConnected || bootstrapping || sessionLifecycle === 'ended'}
              activeSource={liveVideo.activeSource}
              throttleMaxFps={liveVideo.throttleMaxFps}
              onStart={async (source) => sendVideoStreamStart(source)}
              onFrame={(frame) => sendVideoFrame(frame)}
              onStop={(source) => sendVideoStreamEnd(source)}
            />
            <div className="status-line">{statusLabel(status, isStreaming, sessionLifecycle)}</div>
            {sessionError || lastError ? (
              <div className="error-line">{sessionError || lastError}</div>
            ) : null}
            <AskableWsMultiComposer
              disabled={!canSend || bootstrapping}
              isStreaming={isStreaming}
              enableAttachments={enableAttachments}
              onSend={(text) => {
                void sendText(text);
              }}
              onAttachFiles={async (files, onProgress) => {
                for (const file of files) {
                  const fileId = `${file.name}_${file.size}_${file.lastModified}`;
                  const chunks = await buildAttachmentChunkMessages(file);
                  for (let i = 0; i < chunks.length; i += 1) {
                    const ok = sendAttachmentChunk(chunks[i]);
                    if (!ok) {
                      throw new Error(`Attachment upload failed for ${file.name}: socket unavailable`);
                    }
                    onProgress(fileId, ((i + 1) / chunks.length) * 100);
                  }
                }
              }}
            />
          </>
        ) : session ? (
          <AskableWsMultiVoicePane
            language={props.language || 'en'}
            wsUrl={session.wsUrl}
            sessionId={session.sessionId}
            onMicApiReady={props.onMicApiReady}
            onStateChange={(state) => {
              if (!state) {
                props.onVoiceStateChange?.(null);
                return;
              }
              props.onVoiceStateChange?.({
                isRecording: state.isRecording,
                isSpeaking: state.isSpeaking,
                isConnected: state.isConnected,
                displayState: state.displayState,
              });
            }}
          />
        ) : (
          <div className="voice-pane">
            <div className="empty-state">Starting voice session…</div>
          </div>
        )}
      </div>
      </div>
    </>
  );

  return (
    <AskableWsMultiPanelShell
      layout={layout}
      panelBreakpointPx={panelBreakpointPx}
      panelTopOffsetPx={panelTopOffsetPx}
      embedSplit={embedSplit}
      collapsed={collapsed}
      onToggleCollapse={handleToggleCollapse}
    >
      {shell}
    </AskableWsMultiPanelShell>
  );
}

export class AskableWSMultiWidgetBootstrap {
  private hostElement: HTMLElement | null = null;
  private shadowRoot: ShadowRoot | null = null;
  private reactRoot: import('react-dom/client').Root | null = null;
  private config: AskableWsMultiWidgetConfig;

  constructor(config: AskableWsMultiWidgetConfig) {
    this.config = config;
  }

  async init(): Promise<void> {
    const fingerprint = await generateWidgetFingerprint();
    const layout = configLayout(this.config);
    const panelBreakpointPx =
      this.config.panelBreakpointPx ??
      askableWsMultiWidgetCms.panelBreakpointPx ??
      DEFAULT_PANEL_BREAKPOINT_PX;
    const deferSessionStart = shouldDeferSessionStart(
      layout,
      panelBreakpointPx,
      this.config.startCollapsed,
      { operatorEmbed: this.config.operatorEmbed },
    );

    if (this.config.wsUrl && this.config.sessionId) {
      this.mount(this.config.wsUrl, this.config.sessionId, fingerprint);
      return;
    }

    if (deferSessionStart) {
      this.mount(undefined, undefined, fingerprint);
      return;
    }

    const session = await createAskableWsMultiSession({
      siteId: this.config.siteId,
      apiBaseUrl: this.config.apiBaseUrl || '',
      sessionEndpoint: this.config.sessionEndpoint,
      sessionMintHeaders: this.config.sessionMintHeaders,
      language: this.config.language,
      fingerprint,
      interactionMode: this.config.defaultInteractionMode || 'text',
      layout,
    });

    this.mount(session.wsUrl, session.sessionId, fingerprint);
  }

  mount(wsUrl?: string, sessionId?: string, fingerprint?: string): void {
    const { createRoot } = require('react-dom/client') as typeof import('react-dom/client');

    const panelBreakpointPx =
      this.config.panelBreakpointPx ??
      askableWsMultiWidgetCms.panelBreakpointPx ??
      DEFAULT_PANEL_BREAKPOINT_PX;
    const embedSplit = resolveActiveEmbedSplit({
      embed: this.config.embed,
      embedContainer: this.config.embedContainer,
      panelBreakpointPx,
    });
    const container = resolveEmbedContainer(this.config);

    this.hostElement = document.createElement('div');
    this.hostElement.id = 'askable-ws-multi-widget-host';

    if (embedSplit && container !== document.body) {
      if (container.id !== ASKABLE_PANEL_ID) {
        applySplitEmbedContainerStyles(container);
      }
      applySplitEmbedHostStyles(this.hostElement);
    } else {
      this.hostElement.style.cssText = `
        position: static;
        z-index: 999999;
      `;
    }

    this.shadowRoot = this.hostElement.attachShadow({ mode: 'open' });

    const mountPoint = document.createElement('div');
    if (embedSplit) {
      applySplitEmbedMountPointStyles(mountPoint);
    } else {
      mountPoint.style.height = '100%';
    }
    this.shadowRoot.appendChild(mountPoint);

    container.appendChild(this.hostElement);

    this.reactRoot = createRoot(mountPoint);
    this.reactRoot.render(
      React.createElement(AskableWSMultiWidget, {
        siteId: this.config.siteId,
        apiBaseUrl: this.config.apiBaseUrl,
        sessionEndpoint: this.config.sessionEndpoint,
        sessionMintHeaders: this.config.sessionMintHeaders,
        language: this.config.language,
        layout: configLayout(this.config),
        defaultInteractionMode: this.config.defaultInteractionMode,
        enableAttachments: this.config.enableAttachments,
        enableWorkflowStatus: this.config.enableWorkflowStatus,
        enableLiveVideo: this.config.enableLiveVideo,
        panelBreakpointPx: this.config.panelBreakpointPx,
        panelTopOffsetPx: this.config.panelTopOffsetPx,
        startCollapsed: this.config.startCollapsed,
        // Pass the viewport-resolved embed flag so React never assumes split DOM on mobile.
        embed: embedSplit,
        embedContainer: this.config.embedContainer,
        operatorEmbed: this.config.operatorEmbed,
        themeId: this.config.themeId ?? askableWsMultiWidgetCms.defaultThemeId,
        customCss: this.config.customCss,
        customThemeVars: this.config.customThemeVars,
        wsUrl,
        sessionId,
        fingerprint,
      }),
    );
  }

  destroy(): void {
    if (this.reactRoot) {
      this.reactRoot.unmount();
      this.reactRoot = null;
    }
    if (this.hostElement?.parentNode) {
      this.hostElement.parentNode.removeChild(this.hostElement);
    }
    this.hostElement = null;
    this.shadowRoot = null;
  }
}

function configLayout(config: AskableWsMultiWidgetConfig): AskableWsMultiLayout {
  return config.layout || readStoredLayout() || askableWsMultiWidgetCms.defaultLayout;
}

function resolveEmbedContainer(config: AskableWsMultiWidgetConfig): HTMLElement {
  const panelBreakpointPx =
    config.panelBreakpointPx ?? askableWsMultiWidgetCms.panelBreakpointPx ?? DEFAULT_PANEL_BREAKPOINT_PX;

  if (resolveEmbedSplitMode(config)) {
    if (config.embedContainer && config.embedContainer !== 'auto') {
      const custom = document.querySelector(config.embedContainer);
      if (custom instanceof HTMLElement) {
        return custom;
      }
    }
    // Option 1: skip auto split-pane DOM on narrow viewports (iOS FAB clipping).
    if (resolveActiveEmbedSplit({ ...config, panelBreakpointPx })) {
      return ensureSplitPaneDom(panelBreakpointPx);
    }
  }

  if (config.embedContainer && config.embedContainer !== 'auto') {
    const el = document.querySelector(config.embedContainer);
    if (el instanceof HTMLElement) {
      return el;
    }
  }
  if (config.scriptElement?.parentElement instanceof HTMLElement) {
    return config.scriptElement.parentElement;
  }
  return document.body;
}

function applySplitEmbedContainerStyles(container: HTMLElement): void {
  if (!container.style.display) {
    container.style.display = 'flex';
  }
  if (!container.style.flexDirection) {
    container.style.flexDirection = 'column';
  }
  if (!container.style.height) {
    container.style.height = '100%';
  }
  if (!container.style.minHeight) {
    container.style.minHeight = '100%';
  }
}

function parseEmbedAttr(value: string | null): boolean | undefined {
  if (value === 'true' || value === '1' || value === '') {
    return true;
  }
  if (value === 'false' || value === '0') {
    return false;
  }
  return undefined;
}

function parseOptionalPx(value: string | null): number | undefined {
  if (!value) {
    return undefined;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

function parseOptionalBoolean(value: string | null): boolean | undefined {
  if (value === 'true') {
    return true;
  }
  if (value === 'false') {
    return false;
  }
  return undefined;
}

if (typeof window !== 'undefined') {
  (window as unknown as { initAskableWSMultiWidget?: (config: AskableWsMultiWidgetConfig) => AskableWSMultiWidgetBootstrap }).initAskableWSMultiWidget = (
    config,
  ) => new AskableWSMultiWidgetBootstrap(config);

  const script = document.querySelector(
    'script[data-site-id][data-widget="askable-ws-multi"]',
  ) as HTMLScriptElement | null;

  if (script) {
    const siteId = script.getAttribute('data-site-id');
    if (siteId) {
      const widget = new AskableWSMultiWidgetBootstrap({
        siteId,
        apiBaseUrl: script.getAttribute('data-api-base-url') || undefined,
        language: script.getAttribute('data-language') || undefined,
        layout: (script.getAttribute('data-layout') as AskableWsMultiLayout | null) || undefined,
        defaultInteractionMode:
          (script.getAttribute('data-interaction-mode') as AskableWsMultiInteractionMode | null) ||
          undefined,
        themeId: script.getAttribute('data-theme') || askableWsMultiWidgetCms.defaultThemeId,
        customCss: script.getAttribute('data-custom-css') || undefined,
        embed: parseEmbedAttr(script.getAttribute('data-embed')),
        embedContainer: script.getAttribute('data-embed-container') || undefined,
        panelTopOffsetPx: parseOptionalPx(script.getAttribute('data-panel-top-offset')),
        startCollapsed: parseOptionalBoolean(script.getAttribute('data-start-collapsed')),
        enableLiveVideo: parseOptionalBoolean(script.getAttribute('data-enable-live-video')),
        scriptElement: script,
      });
      void widget.init();
    }
  }
}
