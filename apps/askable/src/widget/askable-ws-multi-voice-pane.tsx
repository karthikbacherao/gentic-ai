/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 */

import * as React from 'react';
import {
  AskableWsMultiVoiceTransport,
  type AskableWsMultiVoiceState,
} from './askable-ws-multi-audio-worklet';

type AskableWsMultiVoicePaneProps = {
  language: string;
  wsUrl: string;
  sessionId: string;
  onMicApiReady?: (api: { handleMicClick: () => void; disconnect: () => void }) => void;
  onStateChange?: (state: AskableWsMultiVoiceState | null) => void;
};

/**
 * Voice sub-mode shell with dedicated audio worklet transport (P2-T10).
 */
export function AskableWsMultiVoicePane({
  language,
  wsUrl,
  sessionId,
  onMicApiReady,
  onStateChange,
}: AskableWsMultiVoicePaneProps) {
  const micApiRef = React.useRef<{ handleMicClick: () => void; disconnect: () => void } | null>(null);
  const [voiceState, setVoiceState] = React.useState<AskableWsMultiVoiceState | null>(null);

  const handleVoiceStateChange = React.useCallback(
    (state: AskableWsMultiVoiceState) => {
      setVoiceState(state);
      onStateChange?.(state);
    },
    [onStateChange],
  );

  const isRecording = voiceState?.isRecording === true;
  const isSpeaking = voiceState?.isSpeaking === true;
  const isConnected = voiceState?.isConnected === true;

  const statusLabel = (() => {
    const display = voiceState?.displayState?.trim();
    if (display?.includes('Paused')) {
      return display;
    }
    if (display === 'Connecting...' || display === 'Connecting…') {
      return display;
    }
    if (display === 'Connection error' || display === 'Session ended') {
      return display;
    }
    if (!isConnected) {
      // Socket is lazy — only opens on mic tap. Avoid implying an in-progress connect.
      if (!display || display === 'Click to start' || display === 'Disconnected') {
        return 'Tap mic to connect';
      }
      return display;
    }
    if (isRecording) return 'Listening';
    if (isSpeaking) return 'Agent speaking';
    return display || 'Connected';
  })();

  return (
    <div className="voice-pane" data-testid="awm-voice-pane">
      <div className="status-line" style={{ fontWeight: 600 }}>
        Voice session
      </div>
      <button
        type="button"
        className={`mic-btn${isRecording ? ' recording' : ''}`}
        data-testid="awm-voice-mic-btn"
        aria-label={isRecording ? 'Stop listening' : 'Tap to connect'}
        onClick={() => micApiRef.current?.handleMicClick()}
      >
        {isRecording ? 'Stop' : 'Mic'}
      </button>
      <div className="status-line">{statusLabel}</div>
      <div className="status-line">Session: {sessionId.slice(0, 20)}…</div>
      <div className="status-line" style={{ maxWidth: 280, textAlign: 'center' }}>
        Voice capture and playback routed through {new URL(wsUrl).host}.
      </div>
      <AskableWsMultiVoiceTransport
        key={sessionId}
        language={language}
        wsUrl={wsUrl}
        sessionId={sessionId}
        keepConnectionOnMicStop
        onStateChange={handleVoiceStateChange}
        onMicApiReady={(api) => {
          micApiRef.current = api;
          onMicApiReady?.(api);
        }}
      />
    </div>
  );
}
