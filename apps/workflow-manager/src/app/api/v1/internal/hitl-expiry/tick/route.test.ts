import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const authMocks = vi.hoisted(() => ({
  assertCanMutate: vi.fn(() => null as NextResponse | null),
}));

vi.mock('@/lib/api-auth', () => ({
  assertCanMutate: authMocks.assertCanMutate,
}));

const expiryMocks = vi.hoisted(() => ({
  tickHitlTimeouts: vi.fn(),
}));

vi.mock('@/lib/wm-hitl-expiry', () => ({
  tickHitlTimeouts: expiryMocks.tickHitlTimeouts,
}));

import { POST } from './route';

function request(url = 'http://localhost/api/v1/internal/hitl-expiry/tick') {
  return new NextRequest(url, { method: 'POST' });
}

const emptySummary = {
  examined: 0,
  appended: 0,
  finalized: 0,
  skippedNoDeadline: 0,
  skippedNotYet: 0,
  skippedDuplicate: 0,
  errors: [] as string[],
};

describe('POST /api/v1/internal/hitl-expiry/tick', () => {
  beforeEach(() => {
    authMocks.assertCanMutate.mockReset().mockReturnValue(null);
    expiryMocks.tickHitlTimeouts.mockReset().mockResolvedValue(emptySummary);
  });

  it('returns 401 when assertCanMutate rejects', async () => {
    authMocks.assertCanMutate.mockReturnValue(NextResponse.json({ error: 'Unauthorized' }, { status: 401 }));
    const res = await POST(request());
    expect(res.status).toBe(401);
    expect(expiryMocks.tickHitlTimeouts).not.toHaveBeenCalled();
  });

  it('returns summary from tickHitlTimeouts', async () => {
    expiryMocks.tickHitlTimeouts.mockResolvedValue({
      ...emptySummary,
      examined: 2,
      appended: 1,
      finalized: 1,
    });
    const res = await POST(request());
    expect(res.status).toBe(200);
    const body = (await res.json()) as { ok?: boolean; summary?: { examined: number; finalized: number } };
    expect(body.ok).toBe(true);
    expect(body.summary?.examined).toBe(2);
    expect(body.summary?.finalized).toBe(1);
    expect(expiryMocks.tickHitlTimeouts).toHaveBeenCalledWith({ limit: 25 });
  });

  it('caps limit query at 100', async () => {
    const res = await POST(
      request('http://localhost/api/v1/internal/hitl-expiry/tick?limit=500'),
    );
    expect(res.status).toBe(200);
    expect(expiryMocks.tickHitlTimeouts).toHaveBeenCalledWith({ limit: 100 });
  });

  it('returns 500 when tickHitlTimeouts throws', async () => {
    expiryMocks.tickHitlTimeouts.mockRejectedValue(new Error('db_unavailable'));
    const res = await POST(request());
    expect(res.status).toBe(500);
    const body = (await res.json()) as { error?: string };
    expect(body.error).toBe('db_unavailable');
  });
});
