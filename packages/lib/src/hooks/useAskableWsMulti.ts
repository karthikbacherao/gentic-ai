/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * Server-proxied WebSocket client for askable-ws-multi (text + workflow status).
 */

'use client';

import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import {
  appendUserMessage,
  parseWsMultiInboundMessage,
  reduceWsMultiInboundMessage,
  resetWsMultiReducerState,
} from './askable-ws-multi-reducer';
import { awmLiveVideoDebug } from './awm-live-video-debug';
import {
  initialWsMultiReducerState,
  type WsMultiConnectionStatus,
  type WsMultiReducerState,
  type WsMultiSessionLifecycle,
} from './askable-ws-multi-types';

export type {
  WsMultiChatMessage,
  WsMultiWorkflowStatus,
  WsMultiConnectionStatus,
  WsMultiSessionLifecycle,
} from './askable-ws-multi-types';
export { parseWsMultiInboundMessage, reduceWsMultiInboundMessage, appendUserMessage } from './askable-ws-multi-reducer';

export type UseAskableWsMultiOptions = {
  wsUrl: string | null;
  sessionId?: string;
  enabled?: boolean;
  /** Test harness only — simulates an open socket without a real WebSocket. */
  e2eMockTransport?: boolean;
  /** Optional workflow frame to seed when `e2eMockTransport` is enabled. */
  e2eSeedWorkflowStatus?: {
    workflowId: string;
    status: string;
    message?: string;
    progress?: number;
  };
  onConnectionChange?: (connected: boolean) => void;
  onSessionEnded?: (reason?: string) => void;
  onSessionIdle?: (reason?: string) => void;
};

export type LiveVideoSource = 'camera' | 'screen';

export type WsMultiLiveVideoState = {
  activeSource: LiveVideoSource | null;
  throttleMaxFps: number | null;
};

export type VideoFrameOutboundMessage = {
  type: 'video_frame';
  source: LiveVideoSource;
  mimeType: string;
  data: string;
  sequence: number;
  timestampMs: number;
};

export type AttachmentChunkOutboundMessage = {
  type: 'attachment_chunk';
  attachmentId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  chunkIndex: number;
  chunkTotal: number;
  data: string;
};

function wsMultiReducer(
  state: WsMultiReducerState,
  action:
    | { type: 'inbound'; message: Parameters<typeof reduceWsMultiInboundMessage>[1] }
    | { type: 'append_user'; text: string; turnId: string }
    | { type: 'reset' },
): WsMultiReducerState {
  switch (action.type) {
    case 'inbound':
      return reduceWsMultiInboundMessage(state, action.message);
    case 'append_user':
      return appendUserMessage(state, action.text, action.turnId);
    case 'reset':
      return resetWsMultiReducerState();
    default:
      return state;
  }
}

function createTurnId(prefix = 'user'): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeWsUrl(wsUrl: string): string {
  const url = new URL(wsUrl);
  if (!url.searchParams.has('protocol')) {
    url.searchParams.set('protocol', 'website');
  }
  if (!url.searchParams.has('sampleRate')) {
    url.searchParams.set('sampleRate', '16000');
  }
  return url.toString();
}

const RESUME_TIMEOUT_MS = 30_000;

export function useAskableWsMulti(options: UseAskableWsMultiOptions) {
  const {
    wsUrl,
    sessionId,
    enabled = true,
    e2eMockTransport = false,
    e2eSeedWorkflowStatus,
    onConnectionChange,
    onSessionEnded,
    onSessionIdle,
  } = options;
  const [status, setStatus] = useState<WsMultiConnectionStatus>('idle');
  const [liveVideo, setLiveVideo] = useState<WsMultiLiveVideoState>({
    activeSource: null,
    throttleMaxFps: null,
  });
  const [state, dispatch] = useReducer(wsMultiReducer, initialWsMultiReducerState);
  const wsRef = useRef<WebSocket | null>(null);
  const wsUrlRef = useRef(wsUrl);
  const lifecycleRef = useRef<WsMultiSessionLifecycle>(state.sessionLifecycle);
  const videoFrameSendStatsRef = useRef({ sent: 0, failed: 0, lastSequence: 0 });
  const onConnectionChangeRef = useRef(onConnectionChange);
  const onSessionEndedRef = useRef(onSessionEnded);
  const onSessionIdleRef = useRef(onSessionIdle);
  const resumeWaitersRef = useRef<Array<(ok: boolean) => void>>([]);
  const connectingRef = useRef(false);

  wsUrlRef.current = wsUrl;
  lifecycleRef.current = state.sessionLifecycle;
  onConnectionChangeRef.current = onConnectionChange;
  onSessionEndedRef.current = onSessionEnded;
  onSessionIdleRef.current = onSessionIdle;

  const resolveResumeWaiters = useCallback((ok: boolean) => {
    const waiters = resumeWaitersRef.current;
    resumeWaitersRef.current = [];
    for (const resolve of waiters) {
      resolve(ok);
    }
  }, []);

  const disconnect = useCallback(() => {
    const ws = wsRef.current;
    wsRef.current = null;
    connectingRef.current = false;
    if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
      ws.close();
    }
    setStatus('closed');
    onConnectionChangeRef.current?.(false);
    resolveResumeWaiters(false);
  }, [resolveResumeWaiters]);

  const resetConversation = useCallback(() => {
    dispatch({ type: 'reset' });
  }, []);

  const handleInbound = useCallback(
    (raw: unknown) => {
      if (raw && typeof raw === 'object') {
        const record = raw as Record<string, unknown>;
        if (
          record.type === 'video_stream_ack' &&
          (record.source === 'camera' || record.source === 'screen')
        ) {
          awmLiveVideoDebug('server ack: video_stream_ack', { source: record.source });
          setLiveVideo((prev) => ({ ...prev, activeSource: record.source as LiveVideoSource }));
          return;
        }
        if (record.type === 'video_stream_throttle' && typeof record.maxFps === 'number') {
          awmLiveVideoDebug('server throttle notice', {
            source: record.source,
            maxFps: record.maxFps,
          });
          setLiveVideo((prev) => ({ ...prev, throttleMaxFps: record.maxFps as number }));
          return;
        }
        if (record.type === 'error' && typeof record.message === 'string') {
          const msg = record.message;
          if (msg.toLowerCase().includes('video') || msg.toLowerCase().includes('live')) {
            awmLiveVideoDebug('server error (live video)', { message: msg });
          }
        }
      }

      const parsed = parseWsMultiInboundMessage(raw);
      if (!parsed) {
        return;
      }
      dispatch({ type: 'inbound', message: parsed });
      if (parsed.type === 'session_idle') {
        onSessionIdleRef.current?.(parsed.reason);
      }
      if (parsed.type === 'session_ended' && parsed.canResume !== true) {
        onSessionEndedRef.current?.(parsed.reason);
      }
      if (parsed.type === 'session_resumed') {
        resolveResumeWaiters(true);
      }
    },
    [resolveResumeWaiters],
  );

  const attachSocketHandlers = useCallback(
    (ws: WebSocket, cancelled: () => boolean) => {
      ws.onopen = () => {
        if (cancelled()) return;
        connectingRef.current = false;
        setStatus('open');
        onConnectionChangeRef.current?.(true);
        // Fresh connect without idle resume still unblocks send waiters.
        if (lifecycleRef.current !== 'idle') {
          resolveResumeWaiters(true);
        }
      };

      ws.onmessage = (event) => {
        if (cancelled()) return;
        try {
          const payload = JSON.parse(String(event.data));
          handleInbound(payload);
        } catch {
          // ignore malformed frames
        }
      };

      ws.onerror = () => {
        if (cancelled()) return;
        setStatus('error');
        dispatch({
          type: 'inbound',
          message: { type: 'error', message: 'WebSocket connection error' },
        });
      };

      ws.onclose = () => {
        if (cancelled()) return;
        if (wsRef.current === ws) {
          wsRef.current = null;
        }
        connectingRef.current = false;
        setStatus('closed');
        onConnectionChangeRef.current?.(false);
      };
    },
    [handleInbound, resolveResumeWaiters],
  );

  const resumeSession = useCallback(async (): Promise<boolean> => {
    if (e2eMockTransport) {
      setStatus('open');
      dispatch({ type: 'inbound', message: { type: 'session_resumed', method: 'fresh' } });
      return true;
    }

    const url = wsUrlRef.current;
    if (!url) {
      return false;
    }
    if (lifecycleRef.current === 'ended') {
      return false;
    }

    const existing = wsRef.current;
    if (existing && existing.readyState === WebSocket.OPEN) {
      return true;
    }

    if (connectingRef.current) {
      return new Promise((resolve) => {
        resumeWaitersRef.current.push(resolve);
        setTimeout(() => resolve(false), RESUME_TIMEOUT_MS);
      });
    }

    connectingRef.current = true;
    setStatus('connecting');

    const waitPromise = new Promise<boolean>((resolve) => {
      resumeWaitersRef.current.push(resolve);
      setTimeout(() => resolve(false), RESUME_TIMEOUT_MS);
    });

    let cancelled = false;
    const ws = new WebSocket(normalizeWsUrl(url));
    wsRef.current = ws;
    attachSocketHandlers(ws, () => cancelled);

    const ok = await waitPromise;
    if (!ok && wsRef.current === ws) {
      cancelled = true;
      try {
        ws.close();
      } catch {
        // ignore
      }
      wsRef.current = null;
      connectingRef.current = false;
    }
    return ok;
  }, [attachSocketHandlers, e2eMockTransport]);

  const sendText = useCallback(
    async (text: string, turnId?: string): Promise<boolean> => {
      const trimmed = text.trim();
      if (!trimmed) {
        return false;
      }
      if (lifecycleRef.current === 'ended') {
        return false;
      }

      let ws = wsRef.current;
      if (!ws || ws.readyState !== WebSocket.OPEN) {
        const resumed = await resumeSession();
        if (!resumed) {
          return false;
        }
        ws = wsRef.current;
      }
      if (!ws || ws.readyState !== WebSocket.OPEN) {
        return false;
      }

      const resolvedTurnId = turnId || createTurnId('user');
      dispatch({ type: 'append_user', text: trimmed, turnId: resolvedTurnId });
      ws.send(
        JSON.stringify({
          type: 'text',
          text: trimmed,
          turnId: resolvedTurnId,
        }),
      );
      return true;
    },
    [resumeSession],
  );

  const sendWsPayload = useCallback((payload: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      awmLiveVideoDebug('ws send skipped (socket not open)', {
        type: payload.type,
        readyState: ws?.readyState ?? 'no-socket',
      });
      return false;
    }
    ws.send(JSON.stringify(payload));
    return true;
  }, []);

  const sendVideoStreamStart = useCallback(
    (source: LiveVideoSource, turnId?: string) => {
      if (e2eMockTransport) {
        setLiveVideo({ activeSource: source, throttleMaxFps: 1 });
        return true;
      }
      const resolvedTurnId = turnId || createTurnId('video');
      const ok = sendWsPayload({
        type: 'video_stream_start',
        source,
        turnId: resolvedTurnId,
      });
      awmLiveVideoDebug(ok ? 'sent video_stream_start' : 'failed video_stream_start', {
        source,
        turnId: resolvedTurnId,
      });
      if (ok) {
        setLiveVideo((prev) => ({ ...prev, activeSource: source }));
      }
      return ok;
    },
    [e2eMockTransport, sendWsPayload],
  );

  const sendVideoFrame = useCallback(
    (payload: VideoFrameOutboundMessage) => {
      if (e2eMockTransport) {
        return true;
      }
      const ok = sendWsPayload(payload);
      const stats = videoFrameSendStatsRef.current;
      if (ok) {
        stats.sent += 1;
        stats.lastSequence = payload.sequence;
      } else {
        stats.failed += 1;
      }
      if (payload.sequence === 1 || payload.sequence % 5 === 0) {
        awmLiveVideoDebug(ok ? 'sent video_frame' : 'failed video_frame', {
          source: payload.source,
          sequence: payload.sequence,
          dataChars: payload.data.length,
          sentTotal: stats.sent,
          failedTotal: stats.failed,
        });
      }
      return ok;
    },
    [e2eMockTransport, sendWsPayload],
  );

  const sendVideoStreamEnd = useCallback(
    (source: LiveVideoSource) => {
      if (e2eMockTransport) {
        setLiveVideo({ activeSource: null, throttleMaxFps: null });
        return true;
      }
      const ok = sendWsPayload({ type: 'video_stream_end', source });
      awmLiveVideoDebug(ok ? 'sent video_stream_end' : 'failed video_stream_end', {
        source,
        framesSent: videoFrameSendStatsRef.current.sent,
        framesFailed: videoFrameSendStatsRef.current.failed,
      });
      if (ok) {
        videoFrameSendStatsRef.current = { sent: 0, failed: 0, lastSequence: 0 };
        setLiveVideo({ activeSource: null, throttleMaxFps: null });
      }
      return ok;
    },
    [e2eMockTransport, sendWsPayload],
  );

  const sendAttachmentChunk = useCallback(
    (payload: AttachmentChunkOutboundMessage) => {
      if (e2eMockTransport) {
        handleInbound({
          type: 'attachment_accepted',
          attachmentId: payload.attachmentId,
          fileName: payload.fileName,
          mimeType: payload.mimeType,
          sizeBytes: payload.sizeBytes,
        });
        return true;
      }
      const ws = wsRef.current;
      if (!ws || ws.readyState !== WebSocket.OPEN) {
        return false;
      }
      ws.send(JSON.stringify(payload));
      return true;
    },
    [e2eMockTransport, handleInbound],
  );

  useEffect(() => {
    if (!enabled || !wsUrl) {
      disconnect();
      return undefined;
    }

    if (e2eMockTransport) {
      setStatus('open');
      onConnectionChangeRef.current?.(true);
      if (e2eSeedWorkflowStatus) {
        handleInbound({
          type: 'workflow_status',
          workflowId: e2eSeedWorkflowStatus.workflowId,
          status: e2eSeedWorkflowStatus.status,
          message: e2eSeedWorkflowStatus.message,
          progress: e2eSeedWorkflowStatus.progress,
        });
      }
      return () => {
        setStatus('closed');
        onConnectionChangeRef.current?.(false);
      };
    }

    // Soft-idle: do not auto-reconnect; wait for sendText / resumeSession.
    if (lifecycleRef.current === 'idle' || lifecycleRef.current === 'ended') {
      return undefined;
    }

    let cancelled = false;
    setStatus('connecting');
    connectingRef.current = true;

    const ws = new WebSocket(normalizeWsUrl(wsUrl));
    wsRef.current = ws;
    attachSocketHandlers(ws, () => cancelled);

    return () => {
      cancelled = true;
      connectingRef.current = false;
      if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
        ws.close();
      }
      if (wsRef.current === ws) {
        wsRef.current = null;
      }
    };
  }, [
    wsUrl,
    sessionId,
    enabled,
    e2eMockTransport,
    e2eSeedWorkflowStatus,
    disconnect,
    handleInbound,
    attachSocketHandlers,
  ]);

  const canSend = state.sessionLifecycle !== 'ended';

  return {
    status,
    sessionLifecycle: state.sessionLifecycle,
    resumeUntilMs: state.resumeUntilMs,
    messages: state.messages,
    workflows: state.workflows,
    liveVideo,
    activeAssistantTurnId: state.activeAssistantTurnId,
    lastError: state.lastError,
    isConnected: status === 'open',
    isStreaming: state.activeAssistantTurnId !== null,
    canSend,
    sendText,
    resumeSession,
    sendAttachmentChunk,
    sendVideoStreamStart,
    sendVideoFrame,
    sendVideoStreamEnd,
    disconnect,
    resetConversation,
  };
}
