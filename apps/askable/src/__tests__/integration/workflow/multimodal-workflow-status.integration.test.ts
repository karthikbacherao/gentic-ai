/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * Integration tests — multimodal workflow status stream (P2-I05 foundation).
 */

import { describe, expect, it } from 'vitest';

import {
  scheduleWorkflowStatusPoll,
} from '@/lib/websocket/protocols/workflow-status-bridge';

describe('multimodal workflow status integration (P2-I05)', () => {
  it('emits workflow_status transitions until completed', async () => {
    const sequence = [
      { status: 'running', message: 'queued', progress: 0.1 },
      { status: 'running', message: 'executing', progress: 0.5 },
      { status: 'completed', message: 'done', progress: 1 },
    ];
    let index = 0;

    const client = {
      getInstanceStatus: async () => sequence[Math.min(index++, sequence.length - 1)],
    };

    const emitted: Array<{ status: string; progress?: number }> = [];
    const stop = scheduleWorkflowStatusPoll(
      'wf_integration_1',
      client,
      (msg) => emitted.push({ status: msg.status, progress: msg.progress }),
      { intervalMs: 50, coalesceMs: 10, maxPolls: 10 },
    );

    await new Promise((resolve) => setTimeout(resolve, 250));
    stop();

    expect(emitted.length).toBeGreaterThan(0);
    expect(emitted.some((m) => m.status === 'running')).toBe(true);
    expect(emitted.at(-1)?.status).toBe('completed');
  });
});
