import { beforeEach, describe, expect, it, vi } from 'vitest';
import type Redis from 'ioredis';
import { processDispatchWorkerBatch } from './wm-dispatch-worker-process-batch';

const wmMocks = vi.hoisted(() => ({
  readWmDispatchWorkerGroupMessages: vi.fn(),
  ackWmDispatchMessages: vi.fn(),
}));

vi.mock('@repo/lib/gentic/wm', () => ({
  WM_DISPATCH_WORKER_CONSUMER_GROUP: 'askable-wm-dispatch-workers',
  readWmDispatchWorkerGroupMessages: wmMocks.readWmDispatchWorkerGroupMessages,
  ackWmDispatchMessages: wmMocks.ackWmDispatchMessages,
  wmDispatchSequentialCompletionDedupeKey: (id: string) => `wm-dispatch-seq:${id}`,
  wmDispatchParallelMapSyntheticShardDedupeKey: (dispatchId: string, shardId: string) =>
    `wm-dispatch-pmap-synth:${dispatchId}:${shardId}`,
}));

const minimalSequential = {
  tenantId: 't',
  instanceId: 'i',
  workflowInstanceId: 'i',
  definitionKey: 'k',
  definitionVersion: 'v',
  correlationId: 'c1',
  stepId: 's1',
  stepOrder: 0,
  stepKind: 'sequential' as const,
  taskId: 'i:s1',
  executorAgentId: 'gentic:wm:step-executor:v1',
  workflowClass: 'SYSTEM' as const,
  knowledgeSourceScope: { tenantId: 't' },
  policySnapshotRefs: ['wm:policy:empty:v1'],
};

const minimalParallelMap = {
  ...minimalSequential,
  stepId: 'pm1',
  stepKind: 'parallelMap' as const,
  parallelMap: { maxShards: 2, joinPolicy: 'all_succeeded' as const },
};

describe('processDispatchWorkerBatch', () => {
  const redis = {} as Redis;

  beforeEach(() => {
    wmMocks.readWmDispatchWorkerGroupMessages.mockReset();
    wmMocks.ackWmDispatchMessages.mockReset();
    wmMocks.readWmDispatchWorkerGroupMessages.mockResolvedValue({
      streamKey: 'askable:wm:dispatch:v1',
      entries: [],
    });
  });

  it('posts sequential STEP_COMPLETED and acks', async () => {
    wmMocks.readWmDispatchWorkerGroupMessages.mockResolvedValue({
      streamKey: 'askable:wm:dispatch:v1',
      entries: [{ kind: 'ok', id: '9-0', payload: minimalSequential }],
    });
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const { summary } = await processDispatchWorkerBatch(redis, {
      consumerName: 'c',
      count: 10,
      blockMs: 1,
      baseUrl: 'http://wm.test',
      syntheticParallelMapShards: false,
    });

    expect(summary.posted).toBe(1);
    expect(summary.shardPosts).toBe(0);
    expect(summary.acked).toBe(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(String(init.body)).toContain('"type":"STEP_COMPLETED"');
    expect(wmMocks.ackWmDispatchMessages).toHaveBeenCalledWith(
      redis,
      'askable:wm:dispatch:v1',
      'askable-wm-dispatch-workers',
      ['9-0'],
    );
  });

  it('with synthetic parallelMap, posts STEP_SHARD_COMPLETED per shard then acks parent', async () => {
    wmMocks.readWmDispatchWorkerGroupMessages.mockResolvedValue({
      streamKey: 'askable:wm:dispatch:v1',
      entries: [{ kind: 'ok', id: '10-0', payload: minimalParallelMap }],
    });
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const { summary } = await processDispatchWorkerBatch(redis, {
      consumerName: 'c',
      count: 10,
      blockMs: 1,
      baseUrl: 'http://wm.test',
      syntheticParallelMapShards: true,
    });

    expect(summary.shardPosts).toBe(2);
    expect(summary.posted).toBe(0);
    expect(summary.acked).toBe(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const bodies = fetchMock.mock.calls.map((c) => JSON.parse(String((c[1] as RequestInit).body)));
    expect(bodies.every((b: { type: string }) => b.type === 'STEP_SHARD_COMPLETED')).toBe(true);
    expect(bodies.map((b: { shardId: string }) => b.shardId).sort()).toEqual(['synthetic-0', 'synthetic-1']);
  });

  it('skips parallelMap when synthetic flag is off', async () => {
    wmMocks.readWmDispatchWorkerGroupMessages.mockResolvedValue({
      streamKey: 'askable:wm:dispatch:v1',
      entries: [{ kind: 'ok', id: '11-0', payload: minimalParallelMap }],
    });
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const { summary } = await processDispatchWorkerBatch(redis, {
      consumerName: 'c',
      count: 10,
      blockMs: 1,
      baseUrl: 'http://wm.test',
      syntheticParallelMapShards: false,
    });

    expect(summary.skipped).toBe(1);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(wmMocks.ackWmDispatchMessages).toHaveBeenCalled();
  });
});
