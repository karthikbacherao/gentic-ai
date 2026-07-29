/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * Base stylesheet for askable-ws-multi. Theme colors/spacing come from CSS variables
 * set per [data-awm-theme] via buildAskableWsMultiThemeCss().
 */

export const askableWsMultiBaseStyles = `
:host {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  width: 100%;
}
:host, * { box-sizing: border-box; }
.shell {
  font-family: var(--awm-font-family, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif);
  color: var(--awm-text, #111827);
  background: var(--awm-bg, #ffffff);
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  height: 100%;
  min-height: 0;
  width: 100%;
}
.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--awm-space-sm, 8px);
  flex-wrap: nowrap;
  padding: var(--awm-space-md, 12px) var(--awm-space-lg, 14px);
  border-bottom: 1px solid var(--awm-border, #e5e7eb);
  background: var(--awm-header-bg, var(--awm-surface, #f9fafb));
}
.header-title {
  font-size: var(--awm-font-size, 14px);
  font-weight: 600;
  flex: 1 1 auto;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.header-actions {
  display: flex;
  gap: var(--awm-space-sm, 8px);
  align-items: center;
  flex-wrap: nowrap;
  flex: 0 0 auto;
  justify-content: flex-end;
}
.header-close-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: 1px solid var(--awm-border, #d1d5db);
  border-radius: var(--awm-radius-sm, 8px);
  background: var(--awm-bg, #fff);
  color: var(--awm-text-muted, #6b7280);
  cursor: pointer;
  font-size: 18px;
  line-height: 1;
  padding: 0;
}
.header-close-btn:hover {
  color: var(--awm-text, #111827);
}
.header-close-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.toggle-group {
  display: inline-flex;
  align-items: center;
  border: 1px solid var(--awm-border, #d1d5db);
  border-radius: var(--awm-radius-sm, 8px);
  overflow: hidden;
  background: var(--awm-bg, #fff);
}
.icon-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: none;
  border-right: 1px solid var(--awm-border, #d1d5db);
  background: transparent;
  color: var(--awm-text-muted, #6b7280);
  cursor: pointer;
  padding: 0;
}
.icon-toggle:last-child {
  border-right: none;
}
.icon-toggle.active {
  background: var(--awm-primary, #111827);
  color: var(--awm-primary-contrast, #fff);
}
.icon-toggle:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.header-toggle-icon {
  display: block;
}
.icon-btn {
  border: 1px solid var(--awm-border, #d1d5db);
  background: var(--awm-bg, #fff);
  color: var(--awm-text, #374151);
  border-radius: var(--awm-radius-sm, 8px);
  padding: var(--awm-space-xs, 6px) var(--awm-space-sm, 10px);
  font-size: var(--awm-font-size-sm, 12px);
  cursor: pointer;
}
.icon-btn.active {
  background: var(--awm-primary, #111827);
  color: var(--awm-primary-contrast, #fff);
  border-color: var(--awm-primary, #111827);
}
.icon-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.body {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.transcript {
  flex: 1;
  overflow-y: auto;
  padding: var(--awm-space-md, 12px) var(--awm-space-lg, 14px);
  display: flex;
  flex-direction: column;
  gap: var(--awm-space-sm, 10px);
}
.bubble {
  max-width: 92%;
  padding: var(--awm-space-sm, 10px) var(--awm-space-md, 12px);
  border-radius: var(--awm-radius-lg, 12px);
  font-size: var(--awm-font-size, 14px);
  line-height: 1.45;
  white-space: pre-wrap;
  word-break: break-word;
}
.bubble.user {
  align-self: flex-end;
  background: var(--awm-user-bubble-bg, #111827);
  color: var(--awm-user-bubble-text, #fff);
  border-bottom-right-radius: var(--awm-radius-sm, 4px);
}
.bubble.assistant {
  align-self: flex-start;
  background: var(--awm-assistant-bubble-bg, #f3f4f6);
  color: var(--awm-assistant-bubble-text, #111827);
  border-bottom-left-radius: var(--awm-radius-sm, 4px);
}
.bubble.streaming::after {
  content: '▍';
  animation: awm-blink 1s step-end infinite;
  margin-left: 2px;
}
@keyframes awm-blink {
  50% { opacity: 0; }
}
.empty-state {
  margin: auto;
  text-align: center;
  color: var(--awm-text-muted, #6b7280);
  font-size: var(--awm-font-size-sm, 13px);
  padding: var(--awm-space-lg, 24px) var(--awm-space-md, 12px);
}
.workflow-strip {
  border-top: 1px solid var(--awm-border, #e5e7eb);
  padding: var(--awm-space-sm, 8px) var(--awm-space-md, 12px);
  background: var(--awm-workflow-bg, #fffbeb);
}
.workflow-id {
  font-size: var(--awm-font-size-sm, 12px);
  font-weight: 600;
}
.workflow-status {
  font-size: var(--awm-font-size-sm, 12px);
  font-weight: 600;
}
.workflow-status--success { color: #166534; }
.workflow-status--failed { color: var(--awm-error, #b91c1c); }
.workflow-status--pending { color: #b45309; }
.workflow-status--running { color: var(--awm-primary, #1d4ed8); }
.workflow-message {
  font-size: var(--awm-font-size-sm, 12px);
  color: var(--awm-text-muted, #4b5563);
  margin-top: 2px;
}
.composer {
  border-top: 1px solid var(--awm-border, #e5e7eb);
  padding: var(--awm-space-sm, 10px) var(--awm-space-md, 12px);
  padding-bottom: calc(var(--awm-space-sm, 10px) + env(safe-area-inset-bottom, 0px));
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;
  gap: var(--awm-space-sm, 8px);
}
.composer-row {
  display: flex;
  gap: var(--awm-space-sm, 8px);
  align-items: center;
}
.composer-input-wrap {
  flex: 1;
  display: flex;
  align-items: center;
  gap: var(--awm-space-xs, 4px);
  min-height: 40px;
  border: 1px solid var(--awm-border, #d1d5db);
  border-radius: var(--awm-radius-md, 10px);
  padding: 0 var(--awm-space-xs, 4px) 0 var(--awm-space-md, 12px);
  background: var(--awm-bg, #fff);
}
.composer-input-wrap:focus-within {
  outline: 2px solid color-mix(in srgb, var(--awm-primary, #2563eb) 35%, transparent);
  border-color: var(--awm-primary, #2563eb);
}
.composer-input {
  flex: 1;
  min-width: 0;
  height: 38px;
  border: none;
  padding: 0;
  font-size: var(--awm-font-size, 14px);
  font-family: inherit;
  color: var(--awm-text, #111827);
  background: transparent;
}
.composer-input:focus {
  outline: none;
}
.composer-enter-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 32px;
  height: 32px;
  border: none;
  border-radius: var(--awm-radius-sm, 8px);
  background: var(--awm-primary, #111827);
  color: var(--awm-primary-contrast, #fff);
  cursor: pointer;
}
.composer-enter-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.composer-enter-icon {
  display: block;
}
.attach-btn {
  border: 1px solid var(--awm-border, #d1d5db);
  background: var(--awm-bg, #fff);
  color: var(--awm-text, #111827);
  border-radius: var(--awm-radius-md, 10px);
  padding: var(--awm-space-sm, 10px) var(--awm-space-md, 12px);
  cursor: pointer;
}
.attach-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.attachment-chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--awm-space-xs, 6px);
}
.chip {
  font-size: var(--awm-font-size-sm, 12px);
  background: var(--awm-chip-bg, #eef2ff);
  color: var(--awm-chip-text, #3730a3);
  border-radius: 999px;
  padding: 4px 10px;
}
.live-video-panel {
  padding: 0 var(--awm-space-lg, 14px) var(--awm-space-sm, 8px);
  display: flex;
  flex-direction: column;
  gap: var(--awm-space-sm, 8px);
}
.live-video-toolbar {
  display: flex;
  gap: var(--awm-space-sm, 8px);
}
.live-video-btn {
  border: 1px solid var(--awm-border, #d1d5db);
  background: var(--awm-bg, #fff);
  color: var(--awm-text, #111827);
  border-radius: var(--awm-radius-sm, 8px);
  padding: 6px 10px;
  font-size: var(--awm-font-size-sm, 12px);
  cursor: pointer;
}
.live-video-btn.active {
  background: var(--awm-primary, #111827);
  color: var(--awm-primary-contrast, #fff);
  border-color: var(--awm-primary, #111827);
}
.live-video-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.live-video-preview-wrap {
  position: relative;
  border-radius: var(--awm-radius-md, 10px);
  overflow: hidden;
  border: 1px solid var(--awm-border, #e5e7eb);
  background: #000;
}
.live-video-preview {
  display: block;
  width: 100%;
  max-height: 180px;
  object-fit: cover;
}
.live-video-badge {
  position: absolute;
  left: 8px;
  top: 8px;
  background: rgba(17, 24, 39, 0.72);
  color: #fff;
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 999px;
}
.live-video-hint {
  font-size: var(--awm-font-size-sm, 12px);
  color: var(--awm-text-muted, #6b7280);
}
.status-line {
  font-size: var(--awm-font-size-sm, 12px);
  color: var(--awm-text-muted, #6b7280);
  padding: 0 var(--awm-space-lg, 14px) var(--awm-space-sm, 8px);
}
.error-line {
  color: var(--awm-error, #b91c1c);
  font-size: var(--awm-font-size-sm, 12px);
  padding: 0 var(--awm-space-lg, 14px) var(--awm-space-sm, 8px);
}
.voice-pane {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--awm-space-md, 12px);
  padding: var(--awm-space-lg, 24px);
}
.mic-btn {
  width: 72px;
  height: 72px;
  border-radius: 50%;
  border: none;
  background: var(--awm-primary, #111827);
  color: var(--awm-primary-contrast, #fff);
  font-size: var(--awm-font-size-sm, 13px);
  font-weight: 600;
  cursor: pointer;
  box-shadow: var(--awm-shadow, none);
}
.mic-btn.recording {
  background: var(--awm-error, #dc2626);
}
.collapse-tab {
  position: fixed;
  right: 0;
  top: 50%;
  transform: translateY(-50%);
  z-index: 10001;
  border: 1px solid var(--awm-border, #d1d5db);
  border-right: none;
  border-radius: var(--awm-radius-sm, 8px) 0 0 var(--awm-radius-sm, 8px);
  background: var(--awm-bg, #fff);
  color: var(--awm-text, #111827);
  padding: var(--awm-space-sm, 10px) var(--awm-space-xs, 8px);
  cursor: pointer;
  font-size: var(--awm-font-size-sm, 12px);
  box-shadow: var(--awm-shadow, none);
}
.widget-fab {
  position: fixed;
  right: 20px;
  bottom: calc(20px + env(safe-area-inset-bottom, 0px));
  z-index: 10001;
  width: 46px;
  height: 46px;
  border: 1px solid var(--awm-border, #d1d5db);
  border-radius: 999px;
  background: var(--awm-primary, #111827);
  color: var(--awm-primary-contrast, #fff);
  box-shadow: var(--awm-shadow, 0 8px 20px rgba(0, 0, 0, 0.18));
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.widget-fab-icon {
  font-size: 17px;
  line-height: 1;
}
`;

/** @deprecated Use askableWsMultiBaseStyles + buildAskableWsMultiThemeCss() */
export const askableWsMultiStyles = askableWsMultiBaseStyles;
