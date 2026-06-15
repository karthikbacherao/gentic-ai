/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 */

import { describe, expect, it, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

const tickTaskSchedules = vi.fn();
const authorizeIntegrationWorker = vi.fn();

vi.mock('@/lib/integrations/worker-auth', () => ({
  authorizeIntegrationWorker,
}));

vi.mock('@/lib/schedules/task-schedule-service', () => ({
  tickTaskSchedules,
}));

describe('POST /api/internal/schedules/tick', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authorizeIntegrationWorker.mockReturnValue(null);
  });

  it('rejects unauthorized worker requests', async () => {
    const { NextResponse } = await import('next/server');
    authorizeIntegrationWorker.mockReturnValue(
      NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
    );

    const { POST } = await import('@/app/api/internal/schedules/tick/route');
    const res = await POST(new NextRequest('http://localhost/api/internal/schedules/tick', { method: 'POST' }));

    expect(res.status).toBe(401);
    expect(tickTaskSchedules).not.toHaveBeenCalled();
  });

  it('runs schedule tick and returns summary', async () => {
    tickTaskSchedules.mockResolvedValue({
      tickAt: '2026-06-11T10:00:00.000Z',
      dueCount: 1,
      started: 1,
      failed: 0,
      skipped: 0,
      instanceIds: ['inst-1'],
    });

    const { POST } = await import('@/app/api/internal/schedules/tick/route');
    const res = await POST(
      new NextRequest('http://localhost/api/internal/schedules/tick', {
        method: 'POST',
        headers: { Authorization: 'Bearer secret' },
        body: JSON.stringify({ tickAt: '2026-06-11T10:00:00.000Z' }),
      }),
    );
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.success).toBe(true);
    expect(json.data.started).toBe(1);
    expect(tickTaskSchedules).toHaveBeenCalledWith(new Date('2026-06-11T10:00:00.000Z'));
  });
});
