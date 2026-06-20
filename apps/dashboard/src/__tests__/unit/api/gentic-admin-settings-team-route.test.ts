import { describe, expect, it, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

const mockFindMany = vi.fn();
const mockUpsert = vi.fn();
const mockFindFirst = vi.fn();
const mockUpdate = vi.fn();

vi.mock('@repo/database', () => ({
  default: {
    askbSettings: {
      findMany: (...args: unknown[]) => mockFindMany(...args),
      upsert: (...args: unknown[]) => mockUpsert(...args),
    },
    askbUserRole: {
      findMany: (...args: unknown[]) => mockFindMany(...args),
      upsert: (...args: unknown[]) => mockUpsert(...args),
      findFirst: (...args: unknown[]) => mockFindFirst(...args),
      update: (...args: unknown[]) => mockUpdate(...args),
    },
  },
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

describe('gentic admin settings route', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockFindMany.mockResolvedValue([]);
    mockUpsert.mockResolvedValue({});
  });

  it('GET returns merged defaults', async () => {
    const { GET } = await import('@/app/api/gentic/admin/settings/route');
    const response = await GET(new NextRequest('http://localhost/api/gentic/admin/settings'));
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.success).toBe(true);
    expect(json.settings.model).toBe('gemini-3.5-flash');
    expect(json.settings.sizing).toBe('compact');
  });

  it('PATCH upserts provided keys', async () => {
    mockFindMany.mockResolvedValueOnce([]).mockResolvedValueOnce([
      { key: 'model', value: '"gemini-3.5-flash"' },
    ]);
    mockUpsert.mockResolvedValue({});

    const { PATCH } = await import('@/app/api/gentic/admin/settings/route');
    const response = await PATCH(
      new NextRequest('http://localhost/api/gentic/admin/settings', {
        method: 'PATCH',
        body: JSON.stringify({ model: 'gemini-3.5-flash' }),
      }),
    );
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(mockUpsert).toHaveBeenCalled();
    expect(json.settings.model).toBe('gemini-3.5-flash');
  });
});

describe('gentic admin team route', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSession.role = 'admin';
  });

  it('POST invites a teammate on the tenant', async () => {
    mockUpsert.mockResolvedValue({
      id: 'role-1',
      email: 'teammate@example.com',
      role: 'editor',
      tenantId: 'gentic-user-1',
      isActive: true,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    });

    const { POST } = await import('@/app/api/gentic/admin/team/route');
    const response = await POST(
      new NextRequest('http://localhost/api/gentic/admin/team', {
        method: 'POST',
        body: JSON.stringify({ email: 'teammate@example.com', role: 'editor' }),
      }),
    );
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.member.email).toBe('teammate@example.com');
    expect(mockUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          email_tenantId: { email: 'teammate@example.com', tenantId: 'gentic-user-1' },
        },
      }),
    );
  });
});
