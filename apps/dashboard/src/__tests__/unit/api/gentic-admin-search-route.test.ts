import { describe, expect, it, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

const mockSearch = vi.fn();

vi.mock('@/lib/gentic/admin/search-service', () => ({
  searchGenticOperatorResources: (...args: unknown[]) => mockSearch(...args),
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

describe('gentic admin search route', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSearch.mockResolvedValue([
      {
        id: 'agent-1',
        kind: 'agent',
        name: 'Support Bot',
        shortDescription: 'Handles customer support questions',
        href: '/agents/agent-1',
      },
    ]);
  });

  it('GET returns tenant-scoped search hits', async () => {
    const { GET } = await import('@/app/api/gentic/admin/search/route');
    const response = await GET(
      new NextRequest('http://localhost/api/gentic/admin/search?q=support'),
    );
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(mockSearch).toHaveBeenCalledWith('gentic-user-1', 'support', 20);
    expect(json.results[0].name).toBe('Support Bot');
  });
});
