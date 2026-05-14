import { describe, expect, it, vi } from 'vitest';
import type Redis from 'ioredis';
import {
  WM_COMPLETION_STREAM_KEY,
  publishWorkflowCompletionMessage,
} from './redis-completion-stream';

describe('WM_COMPLETION_STREAM_KEY', () => {
  it('matches WM completion stream name', () => {
    expect(WM_COMPLETION_STREAM_KEY).toBe('askable:wm:completion:v1');
  });
});

describe('publishWorkflowCompletionMessage', () => {
  it('XADDs json field with schemaVersion 1 envelope', async () => {
    const xadd = vi.fn().mockResolvedValue('99-0');
    const redis = { xadd } as unknown as Redis;

    const id = await publishWorkflowCompletionMessage(redis, {
      type: 'STEP_COMPLETED',
      tenantId: 't',
      instanceId: 'i',
      stepId: 's',
      status: 'succeeded',
    });

    expect(id).toBe('99-0');
    expect(xadd).toHaveBeenCalledTimes(1);
    const call = xadd.mock.calls[0] as unknown[];
    expect(call[0]).toBe(WM_COMPLETION_STREAM_KEY);
    expect(call[1]).toBe('*');
    expect(call[2]).toBe('json');
    const json = call[3] as string;
    const parsed = JSON.parse(json) as { schemaVersion: number; type: string; tenantId: string };
    expect(parsed.schemaVersion).toBe(1);
    expect(parsed.type).toBe('STEP_COMPLETED');
    expect(parsed.tenantId).toBe('t');
  });

  it('throws when XADD returns empty id', async () => {
    const xadd = vi.fn().mockResolvedValue(null);
    const redis = { xadd } as unknown as Redis;
    await expect(
      publishWorkflowCompletionMessage(redis, {
        type: 'ORCHESTRATOR_WAKE',
        tenantId: 't',
        instanceId: 'i',
      }),
    ).rejects.toThrow('WM_REDIS_XADD_EMPTY');
  });
});
