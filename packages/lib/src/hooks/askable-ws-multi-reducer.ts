/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 */

import {
  initialWsMultiReducerState,
  type WsMultiChatMessage,
  type WsMultiInboundMessage,
  type WsMultiReducerState,
} from './askable-ws-multi-types';

function nextMessageId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function appendUserMessage(
  state: WsMultiReducerState,
  text: string,
  turnId: string,
): WsMultiReducerState {
  const message: WsMultiChatMessage = {
    id: nextMessageId('user'),
    role: 'user',
    text,
    turnId,
    createdAt: Date.now(),
  };
  return {
    ...state,
    messages: [...state.messages, message],
    lastError: null,
  };
}

export function reduceWsMultiInboundMessage(
  state: WsMultiReducerState,
  message: WsMultiInboundMessage,
): WsMultiReducerState {
  switch (message.type) {
    case 'text_delta': {
      const turnId = message.turnId;
      const messages = [...state.messages];
      const existingIndex = messages.findIndex(
        (m) => m.role === 'assistant' && m.turnId === turnId && m.streaming,
      );

      if (existingIndex >= 0) {
        const existing = messages[existingIndex];
        messages[existingIndex] = {
          ...existing,
          text: existing.text + message.text,
        };
      } else {
        messages.push({
          id: nextMessageId('assistant'),
          role: 'assistant',
          text: message.text,
          turnId,
          streaming: true,
          createdAt: Date.now(),
        });
      }

      return {
        ...state,
        messages,
        activeAssistantTurnId: turnId,
      };
    }
    case 'text': {
      const turnId = message.turnId;
      const messages = [...state.messages];
      const existingIndex = messages.findIndex(
        (m) => m.role === 'assistant' && m.turnId === turnId,
      );

      if (existingIndex >= 0) {
        messages[existingIndex] = {
          ...messages[existingIndex],
          text: message.text,
          streaming: false,
        };
      } else {
        messages.push({
          id: nextMessageId('assistant'),
          role: 'assistant',
          text: message.text,
          turnId,
          streaming: false,
          createdAt: Date.now(),
        });
      }

      return {
        ...state,
        messages,
        activeAssistantTurnId: null,
      };
    }
    case 'workflow_status': {
      const workflows = [...state.workflows];
      const index = workflows.findIndex((w) => w.workflowId === message.workflowId);
      const entry = {
        workflowId: message.workflowId,
        status: message.status,
        message: message.message,
        progress: message.progress,
        updatedAt: Date.now(),
      };
      if (index >= 0) {
        workflows[index] = entry;
      } else {
        workflows.push(entry);
      }
      return { ...state, workflows };
    }
    case 'attachment_accepted':
      return { ...state, lastError: null };
    case 'attachment_rejected':
      return {
        ...state,
        lastError: message.reason,
      };
    case 'error':
      return {
        ...state,
        lastError: message.message || 'WebSocket error',
      };
    case 'session_idle':
      return {
        ...state,
        activeAssistantTurnId: null,
        sessionLifecycle: 'idle',
        resumeUntilMs:
          typeof message.resumeUntilMs === 'number' ? message.resumeUntilMs : state.resumeUntilMs,
        lastError: null,
      };
    case 'session_resumed':
      return {
        ...state,
        sessionLifecycle: 'active',
        lastError: null,
      };
    case 'session_ended':
      return {
        ...state,
        activeAssistantTurnId: null,
        sessionLifecycle: message.canResume === true ? 'idle' : 'ended',
        lastError: message.reason || null,
      };
    default:
      return state;
  }
}

export function resetWsMultiReducerState(): WsMultiReducerState {
  return { ...initialWsMultiReducerState };
}

export function parseWsMultiInboundMessage(raw: unknown): WsMultiInboundMessage | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const record = raw as Record<string, unknown>;
  const type = record.type;
  if (type === 'text_delta' || type === 'text') {
    const text = typeof record.text === 'string' ? record.text : '';
    const turnId = typeof record.turnId === 'string' ? record.turnId : '';
    if (!text || !turnId) {
      return null;
    }
    return { type, text, turnId };
  }
  if (type === 'workflow_status') {
    const workflowId = typeof record.workflowId === 'string' ? record.workflowId : '';
    const status = typeof record.status === 'string' ? record.status : '';
    if (!workflowId || !status) {
      return null;
    }
    return {
      type: 'workflow_status',
      workflowId,
      status,
      message: typeof record.message === 'string' ? record.message : undefined,
      progress: typeof record.progress === 'number' ? record.progress : undefined,
    };
  }
  if (type === 'attachment_accepted') {
    const attachmentId = typeof record.attachmentId === 'string' ? record.attachmentId : '';
    const fileName = typeof record.fileName === 'string' ? record.fileName : '';
    const mimeType = typeof record.mimeType === 'string' ? record.mimeType : '';
    const sizeBytes = typeof record.sizeBytes === 'number' ? record.sizeBytes : NaN;
    if (!attachmentId || !fileName || !mimeType || !Number.isFinite(sizeBytes)) {
      return null;
    }
    return { type: 'attachment_accepted', attachmentId, fileName, mimeType, sizeBytes };
  }
  if (type === 'attachment_rejected') {
    const reason = typeof record.reason === 'string' ? record.reason.trim() : '';
    if (!reason) {
      return null;
    }
    return {
      type: 'attachment_rejected',
      attachmentId: typeof record.attachmentId === 'string' ? record.attachmentId : undefined,
      reason,
    };
  }
  if (type === 'error') {
    return {
      type: 'error',
      message: typeof record.message === 'string' ? record.message : undefined,
    };
  }
  if (type === 'session_idle') {
    return {
      type: 'session_idle',
      reason: typeof record.reason === 'string' ? record.reason : undefined,
      canResume: record.canResume !== false,
      resumeUntilMs: typeof record.resumeUntilMs === 'number' ? record.resumeUntilMs : undefined,
    };
  }
  if (type === 'session_resumed') {
    const method = record.method;
    return {
      type: 'session_resumed',
      method:
        method === 'resumption_handle' || method === 'transcript_replay' || method === 'fresh'
          ? method
          : undefined,
    };
  }
  if (type === 'session_ended') {
    return {
      type: 'session_ended',
      reason: typeof record.reason === 'string' ? record.reason : undefined,
      canResume: record.canResume === true,
    };
  }
  return null;
}
