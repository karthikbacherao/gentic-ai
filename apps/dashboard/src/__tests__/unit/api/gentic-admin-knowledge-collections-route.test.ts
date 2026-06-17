import { describe, expect, it, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

const mockCreate = vi.fn();
const mockCount = vi.fn();
const mockFindFirst = vi.fn();
const mockUpdateMany = vi.fn();

vi.mock('@repo/database', () => ({
  default: {
    askbKnowledgeCollection: {
      count: (...args: unknown[]) => mockCount(...args),
      findFirst: (...args: unknown[]) => mockFindFirst(...args),
      updateMany: (...args: unknown[]) => mockUpdateMany(...args),
      create: (...args: unknown[]) => mockCreate(...args),
    },
  },
}));

vi.mock('@repo/prisma-extension-redis', () => ({
  invalidateModelCache: vi.fn(),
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

describe('gentic admin knowledge collections route', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockCount.mockResolvedValue(0);
    mockFindFirst.mockResolvedValue(null);
    mockUpdateMany.mockResolvedValue({ count: 0 });
    mockCreate.mockResolvedValue({
      id: 'col-1',
      key: 'support-docs',
      name: 'Support docs',
      crawlMode: 'BASIC',
      maxPages: null,
      isDefault: true,
    });
  });

  it('creates a collection for the session tenant', async () => {
    const { POST } = await import('@/app/api/gentic/admin/knowledge/collections/route');
    const request = new NextRequest('http://localhost/api/gentic/admin/knowledge/collections', {
      method: 'POST',
      headers: { Authorization: 'Bearer test-token', 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Support docs' }),
    });
    const response = await POST(request);
    expect(response.status).toBe(201);
    const json = await response.json();
    expect(json.success).toBe(true);
    expect(json.collection.name).toBe('Support docs');
    expect(mockCreate).toHaveBeenCalled();
  });
});
