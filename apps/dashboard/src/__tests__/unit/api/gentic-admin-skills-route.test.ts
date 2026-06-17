import { describe, expect, it, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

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

describe('gentic admin skills route', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns packaged skills catalog', async () => {
    const { GET } = await import('@/app/api/gentic/admin/skills/route');
    const request = new NextRequest('http://localhost/api/gentic/admin/skills', {
      headers: { Authorization: 'Bearer test-token' },
    });
    const response = await GET(request);
    expect(response.status).toBe(200);
    const json = await response.json();
    expect(json.success).toBe(true);
    expect(Array.isArray(json.skills)).toBe(true);
    expect(json.skills.length).toBeGreaterThan(0);
    expect(json.skills[0]).toMatchObject({
      skillId: expect.any(String),
      name: expect.any(String),
      hasTool: expect.any(Boolean),
    });
  });
});
