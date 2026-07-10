/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * CMS content for askable-ws-multi widget (labels, defaults, feature flags).
 */

export const askableWsMultiWidgetCms = {
  widgetId: 'askable-ws-multi',
  title: 'Askable Assistant',
  subtitle: 'Text and voice chat with workflow status',
  defaultLayout: 'panel' as const,
  defaultInteractionMode: 'text' as const,
  panelBreakpointPx: 900,
  scriptTag: {
    widgetAttribute: 'askable-ws-multi',
    bundlePath: '/askable-ws-multi.js',
  },
  features: {
    enableAttachments: true,
    enableWorkflowStatus: true,
    enableLiveVideo: false,
    enableLayoutToggle: true,
    enableModeToggle: true,
    enableTheming: true,
  },
  defaultThemeId: 'dashboard' as const,
  themes: [
    { id: 'shadcn', label: 'Shadcn' },
    { id: 'material', label: 'Material' },
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'modern', label: 'Modern' },
    { id: 'custom', label: 'Custom CSS' },
  ],
  labels: {
    textMode: 'Text',
    voiceMode: 'Voice',
    panelLayout: 'Panel',
    chatLayout: 'Chat',
    send: 'Enter',
    attach: 'Attach',
    emptyTranscript: 'Send a message to start the conversation.',
    connecting: 'Connecting…',
    connected: 'Connected',
    disconnected: 'Disconnected',
  },
  attachmentHints: {
    supportedTypes: 'JPEG, PNG, WebP, WAV, MP3, WebM, MP4',
    maxSizeMb: 20,
  },
} as const;

export type AskableWsMultiWidgetCms = typeof askableWsMultiWidgetCms;
