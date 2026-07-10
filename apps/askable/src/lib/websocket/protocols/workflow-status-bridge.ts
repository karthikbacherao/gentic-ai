/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module askable/websocket/protocols/workflow-status-bridge
 *
 * Bridges workflow manager HTTP poll / Redis completion stream to client `workflow_status` WS events.
 */

import type Redis from 'ioredis';
import type { WorkflowCompletionEnvelope } from '@repo/lib/gentic/wm/workflow-completion-message';
import {
  ackWmCompletionMessages,
  readWmCompletionGroupMessages,
  WM_COMPLETION_CONSUMER_GROUP,
} from '@repo/lib/gentic/wm/redis-completion-consumer';
import type { TurnEnvelope } from '@/lib/multimodal/turn-envelope';
import { withTurnEnvelope } from '@/lib/multimodal/turn-envelope';

export type WorkflowStatusOutboundMessage = {
  type: 'workflow_status';
  workflowId: string;
  status: string;
  message?: string;
  progress?: number;
  channelType?: TurnEnvelope['channelType'];
  turnId?: string;
  traceCorrelationId?: string;
  inputModality?: TurnEnvelope['inputModality'];
};

export type WorkflowPollClient = {
  getInstanceStatus: (workflowId: string) => Promise<{
    status: string;
    message?: string;
    progress?: number;
  }>;
};

const TERMINAL_STATUSES = new Set(['completed', 'failed', 'cancelled', 'error']);

export function isTerminalWorkflowStatus(status: string): boolean {
  return TERMINAL_STATUSES.has(status.trim().toLowerCase());
}

export function buildWorkflowStatusMessage(
  workflowId: string,
  status: string,
  extras?: { message?: string; progress?: number; envelope?: TurnEnvelope },
): WorkflowStatusOutboundMessage {
  const base = {
    type: 'workflow_status' as const,
    workflowId,
    status,
    message: extras?.message,
    progress: extras?.progress,
  };
  return extras?.envelope ? withTurnEnvelope(base, { ...extras.envelope, inputModality: 'workflow' }) : base;
}

export function createHttpWorkflowPollClient(params: {
  baseUrl: string;
  headers?: Record<string, string>;
  fetchImpl?: typeof fetch;
}): WorkflowPollClient {
  const fetchImpl = params.fetchImpl ?? fetch;
  const baseUrl = params.baseUrl.replace(/\/$/, '');

  return {
    async getInstanceStatus(workflowId: string) {
      const response = await fetchImpl(`${baseUrl}/api/v1/instances/${encodeURIComponent(workflowId)}`, {
        method: 'GET',
        headers: params.headers,
      });
      if (!response.ok) {
        throw new Error(`Workflow status HTTP ${response.status}`);
      }
      const payload = (await response.json()) as Record<string, unknown>;
      return {
        status: String(payload.status || payload.state || 'unknown'),
        message: typeof payload.message === 'string' ? payload.message : undefined,
        progress: typeof payload.progress === 'number' ? payload.progress : undefined,
      };
    },
  };
}

/**
 * Schedule polling for workflow instance status. Emits `onStatus` transitions,
 * coalesced to avoid chatty updates from rapid poll intervals.
 */
export function scheduleWorkflowStatusPoll(
  workflowId: string,
  client: WorkflowPollClient,
  onStatus: (message: WorkflowStatusOutboundMessage) => void,
  options: { intervalMs?: number; maxPolls?: number; coalesceMs?: number } = {},
): () => void {
  const intervalMs = options.intervalMs ?? 2000;
  const maxPolls = options.maxPolls ?? 60;
  const coalesceMs = options.coalesceMs ?? 500;
  let polls = 0;
  let stopped = false;
  let lastEmittedKey: string | null = null;
  let pendingMessage: WorkflowStatusOutboundMessage | null = null;
  let flushTimer: ReturnType<typeof setTimeout> | null = null;

  const flush = () => {
    if (flushTimer) {
      clearTimeout(flushTimer);
      flushTimer = null;
    }
    if (!pendingMessage) return;
    const key = `${pendingMessage.status}|${pendingMessage.message || ''}|${pendingMessage.progress ?? ''}`;
    if (key !== lastEmittedKey) {
      lastEmittedKey = key;
      onStatus(pendingMessage);
    }
    pendingMessage = null;
  };

  const scheduleFlush = () => {
    if (flushTimer) return;
    flushTimer = setTimeout(flush, coalesceMs);
  };

  const tick = async () => {
    if (stopped || polls >= maxPolls) {
      flush();
      return;
    }
    polls += 1;
    try {
      const result = await client.getInstanceStatus(workflowId);
      const status = result.status?.trim() || 'unknown';
      pendingMessage = buildWorkflowStatusMessage(workflowId, status, {
        message: result.message,
        progress: result.progress,
      });
      scheduleFlush();
      if (isTerminalWorkflowStatus(status)) {
        stopped = true;
        flush();
      }
    } catch {
      pendingMessage = buildWorkflowStatusMessage(workflowId, 'error', { message: 'Status poll failed' });
      stopped = true;
      flush();
    }
  };

  void tick();
  const timer = setInterval(() => {
    if (stopped) {
      clearInterval(timer);
      return;
    }
    void tick();
  }, intervalMs);

  return () => {
    stopped = true;
    clearInterval(timer);
    if (flushTimer) {
      clearTimeout(flushTimer);
      flushTimer = null;
    }
  };
}

/** Phase 1 stub when WM client is unavailable — emit running then completed. */
export function emitStubWorkflowStatus(
  workflowId: string,
  onStatus: (message: WorkflowStatusOutboundMessage) => void,
  envelope?: TurnEnvelope,
): void {
  onStatus(
    buildWorkflowStatusMessage(workflowId, 'running', {
      message: 'Workflow started',
      envelope,
    }),
  );
  setTimeout(() => {
    onStatus(
      buildWorkflowStatusMessage(workflowId, 'completed', {
        message: 'Workflow completed (stub)',
        envelope,
      }),
    );
  }, 1500);
}

export function mapCompletionEnvelopeToWorkflowStatus(
  envelope: WorkflowCompletionEnvelope,
): { status: string; message?: string; progress?: number } {
  const type = envelope.type?.toUpperCase?.() ?? '';
  if (type.includes('FAILED') || envelope.status === 'failed') {
    return { status: 'failed', message: type || 'Workflow failed' };
  }
  if (type.includes('COMPLETED') || envelope.status === 'succeeded') {
    return { status: 'completed', message: type || 'Workflow completed' };
  }
  if (type.includes('CANCEL')) {
    return { status: 'cancelled', message: type };
  }
  return { status: 'running', message: type || 'Workflow running' };
}

/**
 * Subscribe to WM Redis completion stream for a workflow instance (Phase 5).
 * Falls back to caller-provided poll starter when Redis is unavailable.
 */
export function subscribeWorkflowStatusFromRedis(
  params: {
    redis: Redis;
    instanceId: string;
    consumerName: string;
    onStatus: (message: WorkflowStatusOutboundMessage) => void;
    envelope?: TurnEnvelope;
    blockMs?: number;
    maxReads?: number;
  },
): () => void {
  let stopped = false;
  let reads = 0;
  const maxReads = params.maxReads ?? 120;
  const blockMs = params.blockMs ?? 1000;
  let pendingAck: { streamKey: string; ids: string[] } | null = null;

  const loop = async () => {
    while (!stopped && reads < maxReads) {
      reads += 1;
      try {
        const { streamKey, entries } = await readWmCompletionGroupMessages(params.redis, {
          consumerName: params.consumerName,
          count: 10,
          blockMs,
        });
        const matched = entries.filter((entry) => entry.envelope.instanceId === params.instanceId);
        if (matched.length === 0) {
          continue;
        }
        pendingAck = { streamKey, ids: matched.map((entry) => entry.id) };
        for (const entry of matched) {
          const mapped = mapCompletionEnvelopeToWorkflowStatus(entry.envelope);
          params.onStatus(
            buildWorkflowStatusMessage(params.instanceId, mapped.status, {
              message: mapped.message,
              progress: mapped.progress,
              envelope: params.envelope,
            }),
          );
          if (isTerminalWorkflowStatus(mapped.status)) {
            stopped = true;
            break;
          }
        }
        if (pendingAck?.ids.length) {
          await ackWmCompletionMessages(
            params.redis,
            pendingAck.streamKey,
            WM_COMPLETION_CONSUMER_GROUP,
            pendingAck.ids,
          );
          pendingAck = null;
        }
      } catch {
        stopped = true;
      }
    }
  };

  void loop();

  return () => {
    stopped = true;
  };
}
