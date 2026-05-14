import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const authMocks = vi.hoisted(() => ({
  assertCanRead: vi.fn(() => null as NextResponse | null),
  assertMutatingTenantIdAllowed: vi.fn(() => null as NextResponse | null),
}));

vi.mock('@/lib/api-auth', () => ({
  assertCanRead: authMocks.assertCanRead,
  assertMutatingTenantIdAllowed: authMocks.assertMutatingTenantIdAllowed,
}));

const prismaMock = vi.hoisted(() => ({
  askableWmDefinition: {
    findFirst: vi.fn(),
  },
}));

vi.mock('@repo/database', () => ({
  default: prismaMock,
}));

import { GET } from './route';

const sampleDef = {
  id: 'def-1',
  tenantId: 't1',
  definitionKey: 'k1',
  definitionVersion: 'v1',
  workflowClass: 'TENANT' as const,
  status: 'PUBLISHED' as const,
  compiledGraphJson: { schemaVersion: 1 },
  policySnapshotHash: 'abc',
  sourceMarkdown: null,
  sourceArtifactRef: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe('GET /api/v1/definitions/[definitionKey]/[definitionVersion]', () => {
  beforeEach(() => {
    authMocks.assertCanRead.mockReset().mockReturnValue(null);
    authMocks.assertMutatingTenantIdAllowed.mockReset().mockReturnValue(null);
    prismaMock.askableWmDefinition.findFirst.mockReset();
  });

  it('returns 400 when tenantId is missing', async () => {
    const req = new NextRequest('http://localhost/api/v1/definitions/k1/v1');
    const res = await GET(req, { params: Promise.resolve({ definitionKey: 'k1', definitionVersion: 'v1' }) });
    expect(res.status).toBe(400);
  });

  it('returns definition when found', async () => {
    prismaMock.askableWmDefinition.findFirst.mockResolvedValue(sampleDef);
    const req = new NextRequest('http://localhost/api/v1/definitions/k1/v1?tenantId=t1');
    const res = await GET(req, { params: Promise.resolve({ definitionKey: 'k1', definitionVersion: 'v1' }) });
    expect(res.status).toBe(200);
    const json = (await res.json()) as { definition: typeof sampleDef; correlationId: string };
    expect(json.definition.definitionKey).toBe('k1');
    expect(prismaMock.askableWmDefinition.findFirst).toHaveBeenCalledWith({
      where: { tenantId: 't1', definitionKey: 'k1', definitionVersion: 'v1' },
    });
  });

  it('decodes URL-encoded path segments', async () => {
    prismaMock.askableWmDefinition.findFirst.mockResolvedValue(sampleDef);
    const req = new NextRequest(
      'http://localhost/api/v1/definitions/foo%2Fbar/v%3A1?tenantId=t1',
    );
    const res = await GET(req, {
      params: Promise.resolve({ definitionKey: 'foo%2Fbar', definitionVersion: 'v%3A1' }),
    });
    expect(res.status).toBe(200);
    expect(prismaMock.askableWmDefinition.findFirst).toHaveBeenCalledWith({
      where: { tenantId: 't1', definitionKey: 'foo/bar', definitionVersion: 'v:1' },
    });
  });

  it('returns 404 when not found', async () => {
    prismaMock.askableWmDefinition.findFirst.mockResolvedValue(null);
    const req = new NextRequest('http://localhost/api/v1/definitions/k1/v1?tenantId=t1');
    const res = await GET(req, { params: Promise.resolve({ definitionKey: 'k1', definitionVersion: 'v1' }) });
    expect(res.status).toBe(404);
  });
});
