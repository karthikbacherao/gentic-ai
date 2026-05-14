import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const authMocks = vi.hoisted(() => ({
  assertInternalMetricsAuthorized: vi.fn(() => null as NextResponse | null),
}));

vi.mock('@/lib/api-auth', () => ({
  assertInternalMetricsAuthorized: authMocks.assertInternalMetricsAuthorized,
}));

import { GET } from './route';
import { incrementWmHttpCompletionsAccepted, resetWmHttpMetricsForTests } from '@/lib/wm-metrics';

function request(url = 'http://localhost/api/v1/internal/metrics') {
  return new NextRequest(url, { method: 'GET' });
}

describe('GET /api/v1/internal/metrics', () => {
  beforeEach(() => {
    resetWmHttpMetricsForTests();
    authMocks.assertInternalMetricsAuthorized.mockReset().mockReturnValue(null);
  });

  it('returns 401-shaped response when assertInternalMetricsAuthorized rejects', async () => {
    authMocks.assertInternalMetricsAuthorized.mockReturnValue(
      new NextResponse(JSON.stringify({ error: 'nope' }), { status: 401 }),
    );
    const res = await GET(request());
    expect(res.status).toBe(401);
  });

  it('returns text/plain Prometheus body including counter lines', async () => {
    incrementWmHttpCompletionsAccepted();
    const res = await GET(request());
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toContain('text/plain');
    const text = await res.text();
    expect(text).toContain('wm_http_completions_accepted_total 1');
    expect(text).toContain('wm_http_instances_started_total 0');
    expect(text).toContain('wm_process_uptime_seconds');
  });
});
