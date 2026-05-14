import { describe, expect, it, vi } from 'vitest';
import type Redis from 'ioredis';
import {
  WM_DISPATCH_STUB_CONSUMER_GROUP,
  WM_DISPATCH_WORKER_CONSUMER_GROUP,
  ackWmDispatchMessages,
  ensureWmDispatchConsumerGroup,
  ensureWmDispatchStubConsumerGroup,
  readWmDispatchStubGroupMessages,
  readWmDispatchWorkerGroupMessages,
} from './redis-dispatch-consumer';
import { WM_DISPATCH_STREAM_KEY, buildWorkflowStepDispatchPayload } from './redis-dispatch-stream';

function minimalDispatchEnvelopeJson(): string {
  const p = buildWorkflowStepDispatchPayload({
    tenantId: 't1',
    instanceId: 'i1',
    definitionKey: 'def.k',
    definitionVersion: 'v1',
    policySnapshotHash: '',
    workflowClass: 'SYSTEM',
    stepId: 's1',
    stepOrder: 0,
    stepKind: 'sequential',
  });
  return JSON.stringify({ schemaVersion: 2, ...p });
}

describe('ensureWmDispatchConsumerGroup', () => {
  it('issues XGROUP CREATE MKSTREAM', async () => {
    const xgroup = vi.fn().mockResolvedValue('OK');
    const redis = { xgroup } as unknown as Redis;
    await ensureWmDispatchConsumerGroup(redis, 'stream-a', 'group-a');
    expect(xgroup).toHaveBeenCalledWith('CREATE', 'stream-a', 'group-a', '0', 'MKSTREAM');
  });

  it('ignores BUSYGROUP', async () => {
    const xgroup = vi
      .fn()
      .mockRejectedValue(new Error('BUSYGROUP Consumer Group name already exists'));
    const redis = { xgroup } as unknown as Redis;
    await expect(ensureWmDispatchConsumerGroup(redis, 's', 'g')).resolves.toBeUndefined();
  });

  it('rethrows non-BUSYGROUP errors', async () => {
    const xgroup = vi.fn().mockRejectedValue(new Error('NOAUTH'));
    const redis = { xgroup } as unknown as Redis;
    await expect(ensureWmDispatchConsumerGroup(redis, 's', 'g')).rejects.toThrow('NOAUTH');
  });
});

describe('readWmDispatchStubGroupMessages', () => {
  it('parses schemaVersion 2 json into ok entry', async () => {
    const json = minimalDispatchEnvelopeJson();
    const xreadgroup = vi
      .fn()
      .mockResolvedValue([[WM_DISPATCH_STREAM_KEY, [['1-0', ['json', json]]]]]);
    const xgroup = vi.fn().mockResolvedValue('OK');
    const redis = { xgroup, xreadgroup } as unknown as Redis;

    const { streamKey, entries } = await readWmDispatchStubGroupMessages(redis, {
      consumerName: 'consumer-1',
      count: 5,
      blockMs: 10,
    });

    expect(streamKey).toBe(WM_DISPATCH_STREAM_KEY);
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      kind: 'ok',
      id: '1-0',
      payload: expect.objectContaining({
        tenantId: 't1',
        instanceId: 'i1',
        stepKind: 'sequential',
      }),
    });

    expect(xreadgroup.mock.calls[0]?.[1]).toBe(WM_DISPATCH_STUB_CONSUMER_GROUP);
    expect(xreadgroup.mock.calls[0]?.[2]).toBe('consumer-1');
  });

  it('returns invalid for wrong schemaVersion', async () => {
    const p = buildWorkflowStepDispatchPayload({
      tenantId: 't1',
      instanceId: 'i1',
      definitionKey: 'k',
      definitionVersion: 'v1',
      policySnapshotHash: '',
      workflowClass: 'SYSTEM',
      stepId: 's',
      stepOrder: 0,
      stepKind: 'sequential',
    });
    const badJson = JSON.stringify({ schemaVersion: 1, ...p });
    const xreadgroup = vi
      .fn()
      .mockResolvedValue([[WM_DISPATCH_STREAM_KEY, [['9-0', ['json', badJson]]]]]);
    const redis = { xgroup: vi.fn(), xreadgroup } as unknown as Redis;
    const { entries } = await readWmDispatchStubGroupMessages(redis, {
      consumerName: 'c',
      count: 1,
      blockMs: 0,
    });
    expect(entries[0]).toEqual({ kind: 'invalid', id: '9-0' });
  });

  it('returns invalid when json field is missing', async () => {
    const xreadgroup = vi.fn().mockResolvedValue([[WM_DISPATCH_STREAM_KEY, [['2-0', []]]]]);
    const redis = { xgroup: vi.fn(), xreadgroup } as unknown as Redis;
    const { entries } = await readWmDispatchStubGroupMessages(redis, {
      consumerName: 'c',
      count: 1,
      blockMs: 0,
    });
    expect(entries[0]).toEqual({ kind: 'invalid', id: '2-0' });
  });

  it('passes custom groupName to XGROUP CREATE', async () => {
    const xreadgroup = vi.fn().mockResolvedValue(null);
    const xgroup = vi.fn().mockResolvedValue('OK');
    const redis = { xgroup, xreadgroup } as unknown as Redis;
    await readWmDispatchStubGroupMessages(redis, {
      consumerName: 'x',
      groupName: 'custom-group',
      count: 1,
      blockMs: 0,
    });
    expect(xgroup).toHaveBeenCalledWith(
      'CREATE',
      WM_DISPATCH_STREAM_KEY,
      'custom-group',
      '0',
      'MKSTREAM',
    );
  });
});

describe('readWmDispatchWorkerGroupMessages', () => {
  it('uses worker consumer group for XGROUP and XREADGROUP', async () => {
    const xreadgroup = vi.fn().mockResolvedValue(null);
    const xgroup = vi.fn().mockResolvedValue('OK');
    const redis = { xgroup, xreadgroup } as unknown as Redis;
    await readWmDispatchWorkerGroupMessages(redis, { consumerName: 'w', count: 1, blockMs: 0 });
    expect(xgroup).toHaveBeenCalledWith(
      'CREATE',
      WM_DISPATCH_STREAM_KEY,
      WM_DISPATCH_WORKER_CONSUMER_GROUP,
      '0',
      'MKSTREAM',
    );
    expect(xreadgroup.mock.calls[0]?.[1]).toBe(WM_DISPATCH_WORKER_CONSUMER_GROUP);
  });
});

describe('ensureWmDispatchStubConsumerGroup', () => {
  it('creates stub group on default stream', async () => {
    const xgroup = vi.fn().mockResolvedValue('OK');
    const redis = { xgroup } as unknown as Redis;
    await ensureWmDispatchStubConsumerGroup(redis);
    expect(xgroup).toHaveBeenCalledWith(
      'CREATE',
      WM_DISPATCH_STREAM_KEY,
      WM_DISPATCH_STUB_CONSUMER_GROUP,
      '0',
      'MKSTREAM',
    );
  });
});

describe('ackWmDispatchMessages', () => {
  it('skips XACK when ids empty', async () => {
    const xack = vi.fn();
    const redis = { xack } as unknown as Redis;
    await ackWmDispatchMessages(redis, 'sk', 'gk', []);
    expect(xack).not.toHaveBeenCalled();
  });

  it('calls redis.xack with stream, group, and ids', async () => {
    const xack = vi.fn().mockResolvedValue(2);
    const redis = { xack } as unknown as Redis;
    await ackWmDispatchMessages(redis, 'sk', 'gk', ['a', 'b']);
    expect(xack).toHaveBeenCalledWith('sk', 'gk', 'a', 'b');
  });
});

describe('consumer group names', () => {
  it('keeps stub and worker groups distinct', () => {
    expect(WM_DISPATCH_STUB_CONSUMER_GROUP).not.toBe(WM_DISPATCH_WORKER_CONSUMER_GROUP);
  });
});
