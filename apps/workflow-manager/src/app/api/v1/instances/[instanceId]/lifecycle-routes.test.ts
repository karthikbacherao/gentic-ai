import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const lc = vi.hoisted(() => ({
  pauseAskableWmInstance: vi.fn(),
  interruptAskableWmInstance: vi.fn(),
  resumeAskableWmInstance: vi.fn(),
}));

vi.mock('@/lib/wm-instance-lifecycle', () => ({
  pauseAskableWmInstance: lc.pauseAskableWmInstance,
  interruptAskableWmInstance: lc.interruptAskableWmInstance,
  resumeAskableWmInstance: lc.resumeAskableWmInstance,
}));

const authMocks = vi.hoisted(() => ({
  assertCanMutate: vi.fn(() => null as NextResponse | null),
  assertMutatingTenantIdAllowed: vi.fn(() => null as NextResponse | null),
}));

vi.mock('@/lib/api-auth', () => ({
  assertCanMutate: authMocks.assertCanMutate,
  assertMutatingTenantIdAllowed: authMocks.assertMutatingTenantIdAllowed,
}));

import { POST as postPause } from './pause/route';
import { POST as postInterrupt } from './interrupt/route';
import { POST as postResume } from './resume/route';

describe('POST /api/v1/instances/[instanceId]/pause|interrupt|resume (W11)', () => {
  beforeEach(() => {
    authMocks.assertCanMutate.mockReset().mockReturnValue(null);
    authMocks.assertMutatingTenantIdAllowed.mockReset().mockReturnValue(null);
    lc.pauseAskableWmInstance.mockReset();
    lc.interruptAskableWmInstance.mockReset();
    lc.resumeAskableWmInstance.mockReset();
  });

  it('pause returns 400 without tenantId', async () => {
    const res = await postPause(new NextRequest('http://localhost/pause', { method: 'POST', body: '{}' }), {
      params: Promise.resolve({ instanceId: 'i1' }),
    });
    expect(res.status).toBe(400);
  });

  it('pause forwards to lifecycle and returns 200', async () => {
    lc.pauseAskableWmInstance.mockResolvedValue({ ok: true, instance: { id: 'i1', status: 'PAUSED' } });
    const res = await postPause(
      new NextRequest('http://localhost/pause?tenantId=t1', { method: 'POST', body: '{}' }),
      { params: Promise.resolve({ instanceId: 'i1' }) },
    );
    expect(res.status).toBe(200);
    expect(lc.pauseAskableWmInstance).toHaveBeenCalledWith(
      expect.objectContaining({ tenantId: 't1', instanceId: 'i1' }),
    );
  });

  it('interrupt returns 400 when body invalid', async () => {
    const res = await postInterrupt(
      new NextRequest('http://localhost/interrupt?tenantId=t1', { method: 'POST', body: '{}' }),
      { params: Promise.resolve({ instanceId: 'i1' }) },
    );
    expect(res.status).toBe(400);
  });

  it('interrupt forwards reason to lifecycle', async () => {
    lc.interruptAskableWmInstance.mockResolvedValue({
      ok: true,
      instance: { id: 'i1', status: 'INTERRUPTED' },
    });
    const res = await postInterrupt(
      new NextRequest('http://localhost/interrupt?tenantId=t1', {
        method: 'POST',
        body: JSON.stringify({ reason: 'operator_cancel' }),
      }),
      { params: Promise.resolve({ instanceId: 'i1' }) },
    );
    expect(res.status).toBe(200);
    expect(lc.interruptAskableWmInstance).toHaveBeenCalledWith(
      expect.objectContaining({ tenantId: 't1', instanceId: 'i1', reason: 'operator_cancel' }),
    );
  });

  it('resume returns 409 payload from lifecycle', async () => {
    lc.resumeAskableWmInstance.mockResolvedValue({
      ok: false,
      httpStatus: 409,
      error: 'resume requires PAUSED or INTERRUPTED (current: RUNNING)',
    });
    const res = await postResume(
      new NextRequest('http://localhost/resume?tenantId=t1', { method: 'POST', body: '{}' }),
      { params: Promise.resolve({ instanceId: 'i1' }) },
    );
    expect(res.status).toBe(409);
  });
});
