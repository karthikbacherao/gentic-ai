import { describe, expect, it, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

const mockSummary = vi.fn();

vi.mock('@/lib/gentic/admin/observability-service', () => ({
  loadGenticObservabilitySummary: (...args: unknown[]) => mockSummary(...args),
}));

const mockSession = {
  userId: 'user-1',
  email: 'owner@example.com',
  tenantId: 'gentic-user-1',
  role: 'admin',
};

vi.mock('@/lib/gentic/admin/route-auth', () => ({
  requireGenticAdminSession: vi.fn(async () => mockSession),
  isGenticAuthFailure: (value: unknown) => value instanceof Response,
}));

describe('gentic admin observability summary route', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSummary.mockResolvedValue({
      activityLast7d: 3,
      widgetEventsLast7d: 12,
      sessionStartsLast7d: 4,
      integrationAuditsLast7d: 2,
      billingCostLast30d: 1.25,
      totalRedactions: 9,
    });
  });

  it('GET returns tenant-scoped summary', async () => {
    const { GET } = await import('@/app/api/gentic/admin/observability/summary/route');
    const response = await GET(
      new NextRequest('http://localhost/api/gentic/admin/observability/summary'),
    );
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(mockSummary).toHaveBeenCalledWith('gentic-user-1');
    expect(json.summary.widgetEventsLast7d).toBe(12);
  });
});
