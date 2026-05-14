import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetWmHttpMetricsForTests, getWmHttpMetricsSnapshot } from './wm-metrics';

const h = vi.hoisted(() => ({
  xlen: vi.fn(),
  quit: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@repo/lib/gentic/wm', () => ({
  WM_COMPLETION_STREAM_KEY: 'askable:wm:completion:v1',
  WM_DISPATCH_STREAM_KEY: 'askable:wm:dispatch:v1',
  createWmRedisClient: vi.fn(() => ({ xlen: h.xlen, quit: h.quit })),
}));

import { assertCompletionStreamBackpressureOk, assertDispatchStreamBackpressureOk } from './wm-completion-backpressure';

describe('wm-completion-backpressure (W17)', () => {
  beforeEach(() => {
    resetWmHttpMetricsForTests();
    h.xlen.mockReset();
    h.quit.mockReset().mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('skips Redis when cap env is unset', async () => {
    const r = await assertCompletionStreamBackpressureOk('redis://127.0.0.1:6379', 'cid');
    expect(r).toBeNull();
    expect(h.xlen).not.toHaveBeenCalled();
  });

  it('returns null when stream length is below cap', async () => {
    vi.stubEnv('WORKFLOW_MANAGER_COMPLETION_STREAM_MAX_XLEN_BEFORE_429', '100');
    h.xlen.mockResolvedValue(50);
    const r = await assertCompletionStreamBackpressureOk('redis://127.0.0.1:6379', 'cid');
    expect(r).toBeNull();
    expect(h.quit).toHaveBeenCalled();
  });

  it('returns 429 when stream length is at or above cap', async () => {
    vi.stubEnv('WORKFLOW_MANAGER_COMPLETION_STREAM_MAX_XLEN_BEFORE_429', '10');
    h.xlen.mockResolvedValue(10);
    const r = await assertCompletionStreamBackpressureOk('redis://127.0.0.1:6379', 'corr');
    expect(r?.status).toBe(429);
    expect(r?.headers.get('Retry-After')).toBe('5');
    expect(getWmHttpMetricsSnapshot().httpBackpressure429).toBe(1);
  });

  it('returns 429 for dispatch stream when cap exceeded', async () => {
    vi.stubEnv('WORKFLOW_MANAGER_DISPATCH_STREAM_MAX_XLEN_BEFORE_429', '5');
    h.xlen.mockResolvedValue(6);
    const r = await assertDispatchStreamBackpressureOk('redis://127.0.0.1:6379', 'cid-d');
    expect(r?.status).toBe(429);
    const j = (await r!.json()) as { error?: string; streamKey?: string };
    expect(j.error).toBe('dispatch_stream_backpressure');
    expect(j.streamKey).toContain('dispatch');
    expect(getWmHttpMetricsSnapshot().httpDispatchBackpressure429).toBe(1);
  });
});
