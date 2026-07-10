/**
 * Integration tests — multimodal session replay (P5-I01, P5-I02).
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createTurnEnvelope, withTurnEnvelope } from '@/lib/multimodal/turn-envelope';

const redisStore = new Map<string, string[]>();

vi.mock('@/lib/redis', () => ({
  default: {
    multi: vi.fn(() => {
      const ops: Array<() => Promise<unknown>> = [];
      const chain = {
        lpush: (key: string, value: string) => {
          ops.push(async () => {
            const list = redisStore.get(key) ?? [];
            list.unshift(value);
            redisStore.set(key, list);
          });
          return chain;
        },
        ltrim: (key: string, start: number, end: number) => {
          ops.push(async () => {
            const list = redisStore.get(key) ?? [];
            redisStore.set(key, list.slice(start, end + 1));
          });
          return chain;
        },
        expire: () => {
          ops.push(async () => undefined);
          return chain;
        },
        exec: async () => {
          for (const op of ops) {
            await op();
          }
          return [];
        },
      };
      return chain;
    }),
    lrange: vi.fn(async (key: string, start: number, end: number) => {
      const list = redisStore.get(key) ?? [];
      if (end === -1) {
        return list.slice(start);
      }
      return list.slice(start, end + 1);
    }),
    get: vi.fn(async () => null),
  },
}));

vi.mock('@/lib/conversation-summary', () => ({
  getConversationSummaryBySessionId: vi.fn(async () => ({
    sessionId: 'sess_replay_1',
    summary: 'User asked about pricing.',
    timestamp: Date.now(),
    conversationType: 'website',
    agentId: 'agent_replay_1',
  })),
  getLiveChatConversationKey: (agentId: string, sessionId: string) =>
    `conversation:live:chat:agent:${agentId}:${sessionId}`,
}));

import {
  appendMultimodalSessionEvent,
  getMultimodalSessionEvents,
} from '@/lib/multimodal/multimodal-session-events';
import { buildSessionReplay } from '@/lib/multimodal/session-replay';

describe('multimodal session replay integration (P5-I01, P5-I02)', () => {
  beforeEach(() => {
    redisStore.clear();
  });

  it('P5-I01: reconstructs text, attachment, and workflow events by sessionId', async () => {
    const userEnvelope = createTurnEnvelope({
      turnId: 'turn_user_1',
      inputModality: 'text',
    });
    const workflowEnvelope = {
      ...userEnvelope,
      inputModality: 'workflow' as const,
    };

    await appendMultimodalSessionEvent('sess_replay_1', {
      type: 'user_text',
      ...userEnvelope,
      payload: { textLength: 12, preview: 'hello there' },
    });
    await appendMultimodalSessionEvent('sess_replay_1', {
      type: 'assistant_text',
      traceCorrelationId: userEnvelope.traceCorrelationId,
      turnId: 'turn_assistant_1',
      inputModality: 'text',
      payload: { textLength: 20 },
    });
    await appendMultimodalSessionEvent('sess_replay_1', {
      type: 'attachment_accepted',
      turnId: 'turn_att_1',
      traceCorrelationId: userEnvelope.traceCorrelationId,
      inputModality: 'image',
      payload: {
        attachmentId: 'att_1',
        fileName: 'diagram.png',
        mimeType: 'image/png',
        sizeBytes: 2048,
        data: 'SHOULD_BE_REDACTED',
      },
    });
    await appendMultimodalSessionEvent('sess_replay_1', {
      type: 'workflow_status',
      ...workflowEnvelope,
      payload: { workflowId: 'wf_123', status: 'running', message: 'step 1' },
    });

    const stored = await getMultimodalSessionEvents('sess_replay_1');
    expect(stored).toHaveLength(4);
    expect(stored[0].type).toBe('user_text');
    expect(stored[2].payload).not.toHaveProperty('data');

    const replay = await buildSessionReplay('sess_replay_1', { agentId: 'agent_replay_1' });
    expect(replay?.sessionId).toBe('sess_replay_1');
    expect(replay?.summary?.summary).toContain('pricing');
    expect(replay?.events.map((event) => event.type)).toEqual([
      'user_text',
      'assistant_text',
      'attachment_accepted',
      'workflow_status',
    ]);
    expect(replay?.attachmentMetadata[0]).toMatchObject({
      attachmentId: 'att_1',
      fileName: 'diagram.png',
    });
  });

  it('P5-I02: shares traceCorrelationId across tool/workflow related events', async () => {
    const envelope = createTurnEnvelope({
      turnId: 'turn_corr_1',
      inputModality: 'text',
    });
    const workflowStatus = withTurnEnvelope(
      {
        type: 'workflow_status',
        workflowId: 'wf_corr',
        status: 'completed',
      },
      { ...envelope, inputModality: 'workflow' },
    );

    await appendMultimodalSessionEvent('sess_corr', {
      type: 'user_text',
      ...envelope,
      payload: { preview: 'start workflow' },
    });
    await appendMultimodalSessionEvent('sess_corr', {
      type: 'workflow_status',
      channelType: workflowStatus.channelType,
      turnId: workflowStatus.turnId,
      traceCorrelationId: workflowStatus.traceCorrelationId,
      inputModality: workflowStatus.inputModality,
      payload: {
        workflowId: 'wf_corr',
        status: 'completed',
      },
    });

    const events = await getMultimodalSessionEvents('sess_corr');
    const correlationIds = new Set(events.map((event) => event.traceCorrelationId));
    expect(correlationIds.size).toBe(1);
    expect([...correlationIds][0]).toBe(envelope.traceCorrelationId);
  });
});
