/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * Unit tests — workflow status bridge coalescer (P2-U06).
 */

import { describe, expect, it, vi } from 'vitest';

import {
  createHttpWorkflowPollClient,
  mapCompletionEnvelopeToWorkflowStatus,
  scheduleWorkflowStatusPoll,
} from '@/lib/websocket/protocols/workflow-status-bridge';

describe('workflow-status-bridge (Phase 2)', () => {
  it('creates HTTP poll client against WM base url', async () => {
    const fetchImpl = vi.fn(async () => ({
      ok: true,
      json: async () => ({ status: 'running', message: 'ok', progress: 0.3 }),
    })) as unknown as typeof fetch;

    const client = createHttpWorkflowPollClient({
      baseUrl: 'http://wm.local/',
      fetchImpl,
    });

    const result = await client.getInstanceStatus('wf_1');
    expect(fetchImpl).toHaveBeenCalledWith(
      'http://wm.local/api/v1/instances/wf_1',
      expect.objectContaining({ method: 'GET' }),
    );
    expect(result.status).toBe('running');
    expect(result.progress).toBe(0.3);
  });

  it('P2-U06: coalesces rapid poll updates into fewer emits', async () => {
    vi.useFakeTimers();
    const statuses = [
      { status: 'running', message: 'step-1', progress: 0.1 },
      { status: 'running', message: 'step-2', progress: 0.2 },
      { status: 'running', message: 'step-3', progress: 0.3 },
      { status: 'completed', message: 'done', progress: 1 },
    ];
    let idx = 0;

    const client = {
      getInstanceStatus: vi.fn(async () => statuses[Math.min(idx++, statuses.length - 1)]),
    };

    const emitted: Array<{ status: string; message?: string }> = [];
    const stop = scheduleWorkflowStatusPoll('wf_1', client, (msg) => {
      emitted.push({ status: msg.status, message: msg.message });
    }, { intervalMs: 100, coalesceMs: 500, maxPolls: 10 });

    await vi.advanceTimersByTimeAsync(1200);
    stop();

    expect(emitted.length).toBeLessThanOrEqual(3);
    expect(emitted.at(-1)?.status).toBe('completed');
    vi.useRealTimers();
  });

  it('P5-T04: maps WM completion envelope statuses', () => {
    expect(mapCompletionEnvelopeToWorkflowStatus({
      schemaVersion: 1,
      type: 'STEP_COMPLETED',
      tenantId: 't1',
      instanceId: 'wf_1',
      status: 'succeeded',
    }).status).toBe('completed');

    expect(mapCompletionEnvelopeToWorkflowStatus({
      schemaVersion: 1,
      type: 'STEP_FAILED',
      tenantId: 't1',
      instanceId: 'wf_1',
      status: 'failed',
    }).status).toBe('failed');
  });
});
