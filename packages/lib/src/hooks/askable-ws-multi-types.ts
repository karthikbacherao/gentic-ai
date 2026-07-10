/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 */

export type WsMultiConnectionStatus = 'idle' | 'connecting' | 'open' | 'closed' | 'error';

export type WsMultiChatRole = 'user' | 'assistant';

export type WsMultiChatMessage = {
  id: string;
  role: WsMultiChatRole;
  text: string;
  turnId: string;
  streaming?: boolean;
  createdAt: number;
};

export type WsMultiWorkflowStatus = {
  workflowId: string;
  status: string;
  message?: string;
  progress?: number;
  updatedAt: number;
};

export type WsMultiInboundMessage =
  | { type: 'text_delta'; text: string; turnId: string }
  | { type: 'text'; text: string; turnId: string }
  | {
      type: 'attachment_accepted';
      attachmentId: string;
      fileName: string;
      mimeType: string;
      sizeBytes: number;
    }
  | { type: 'attachment_rejected'; attachmentId?: string; reason: string }
  | {
      type: 'workflow_status';
      workflowId: string;
      status: string;
      message?: string;
      progress?: number;
    }
  | { type: 'error'; message?: string }
  | { type: 'session_ended'; reason?: string };

export type WsMultiReducerState = {
  messages: WsMultiChatMessage[];
  workflows: WsMultiWorkflowStatus[];
  activeAssistantTurnId: string | null;
  lastError: string | null;
};

export const initialWsMultiReducerState: WsMultiReducerState = {
  messages: [],
  workflows: [],
  activeAssistantTurnId: null,
  lastError: null,
};
