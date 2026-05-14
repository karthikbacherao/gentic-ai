import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const authMocks = vi.hoisted(() => ({
  assertCanMutate: vi.fn(() => null as NextResponse | null),
  assertCanRead: vi.fn(() => null as NextResponse | null),
  assertMutatingTenantIdAllowed: vi.fn(() => null as NextResponse | null),
}));

vi.mock('@/lib/api-auth', () => ({
  assertCanMutate: authMocks.assertCanMutate,
  assertCanRead: authMocks.assertCanRead,
  assertMutatingTenantIdAllowed: authMocks.assertMutatingTenantIdAllowed,
}));

const registerMocks = vi.hoisted(() => ({
  registerAskableWmDefinition: vi.fn(),
}));

vi.mock('@/lib/wm-register-definition', () => ({
  registerAskableWmDefinition: registerMocks.registerAskableWmDefinition,
}));

const prismaMock = vi.hoisted(() => ({
  askableWmDefinition: {
    findMany: vi.fn(),
  },
}));

vi.mock('@repo/database', () => ({
  default: prismaMock,
}));

import { GET, POST } from './route';

function postJson(body: unknown, extraHeaders?: Record<string, string>) {
  return new NextRequest('http://localhost/api/v1/definitions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...extraHeaders },
    body: JSON.stringify(body),
  });
}

const sampleDef = {
  id: 'def-1',
  tenantId: 't1',
  definitionKey: 'k1',
  definitionVersion: 'v1',
  workflowClass: 'TENANT' as const,
  status: 'PUBLISHED' as const,
  compiledGraphJson: null,
  policySnapshotHash: '',
  sourceMarkdown: null,
  sourceArtifactRef: 'ref://x',
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe('GET /api/v1/definitions', () => {
  beforeEach(() => {
    authMocks.assertCanRead.mockReset().mockReturnValue(null);
    prismaMock.askableWmDefinition.findMany.mockReset();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('returns definitions list', async () => {
    prismaMock.askableWmDefinition.findMany.mockResolvedValue([sampleDef]);
    const res = await GET(new NextRequest('http://localhost/api/v1/definitions'));
    expect(res.status).toBe(200);
    const json = (await res.json()) as { definitions: unknown[]; correlationId: string };
    expect(json.definitions).toHaveLength(1);
    expect(json.correlationId).toBeDefined();
  });

  it('scopes findMany to MUTATING_TENANT_IDS when env is set', async () => {
    vi.stubEnv('WORKFLOW_MANAGER_MUTATING_TENANT_IDS', ' alpha , beta ');
    prismaMock.askableWmDefinition.findMany.mockResolvedValue([]);
    const res = await GET(new NextRequest('http://localhost/api/v1/definitions'));
    expect(res.status).toBe(200);
    expect(prismaMock.askableWmDefinition.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { tenantId: { in: ['alpha', 'beta'] } },
      }),
    );
  });
});

describe('POST /api/v1/definitions', () => {
  beforeEach(() => {
    authMocks.assertCanMutate.mockReset().mockReturnValue(null);
    authMocks.assertMutatingTenantIdAllowed.mockReset().mockReturnValue(null);
    registerMocks.registerAskableWmDefinition.mockReset();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('returns 400 on invalid JSON', async () => {
    const res = await POST(
      new NextRequest('http://localhost/api/v1/definitions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: 'not-json',
      }),
    );
    expect(res.status).toBe(400);
  });

  it('returns 400 on invalid body', async () => {
    const res = await POST(postJson({ tenantId: '' }));
    expect(res.status).toBe(400);
    const json = (await res.json()) as { error: string };
    expect(json.error).toBe('Invalid body');
  });

  it('returns 503 when register reports missing Gemini for compile', async () => {
    registerMocks.registerAskableWmDefinition.mockResolvedValue({
      ok: false,
      error: 'missing_gemini_for_compile',
    });
    const res = await POST(
      postJson({
        tenantId: 't1',
        definitionKey: 'k',
        definitionVersion: 'v1',
        sourceMarkdown: '# x',
      }),
    );
    expect(res.status).toBe(503);
  });

  it('returns 422 when compilation fails', async () => {
    registerMocks.registerAskableWmDefinition.mockResolvedValue({
      ok: false,
      error: 'compile_failed',
      graph: {},
      diagnostics: [{ severity: 'error' as const, message: 'bad' }],
    });
    const res = await POST(
      postJson({
        tenantId: 't1',
        definitionKey: 'k',
        definitionVersion: 'v1',
        sourceMarkdown: '# bad',
      }),
    );
    expect(res.status).toBe(422);
  });

  it('returns 200 when definition already exists', async () => {
    registerMocks.registerAskableWmDefinition.mockResolvedValue({
      ok: true,
      created: false,
      definition: sampleDef,
    });
    const res = await POST(
      postJson({
        tenantId: 't1',
        definitionKey: 'k1',
        definitionVersion: 'v1',
        sourceArtifactRef: 'ref://x',
        compile: false,
      }),
    );
    expect(res.status).toBe(200);
    const json = (await res.json()) as { created: boolean };
    expect(json.created).toBe(false);
  });

  it('returns 201 when definition is created', async () => {
    registerMocks.registerAskableWmDefinition.mockResolvedValue({
      ok: true,
      created: true,
      definition: sampleDef,
    });
    const res = await POST(
      postJson({
        tenantId: 't1',
        definitionKey: 'k1',
        definitionVersion: 'v1',
        sourceArtifactRef: 'ref://x',
        compile: false,
      }),
    );
    expect(res.status).toBe(201);
    const json = (await res.json()) as { created: boolean };
    expect(json.created).toBe(true);
  });

  it('returns 403 when tenant allowlist rejects tenantId', async () => {
    authMocks.assertMutatingTenantIdAllowed.mockReturnValue(
      NextResponse.json({ error: 'tenant_not_allowed' }, { status: 403 }),
    );
    const res = await POST(
      postJson({
        tenantId: 'evil',
        definitionKey: 'k',
        definitionVersion: 'v1',
        sourceArtifactRef: 'ref://x',
        compile: false,
      }),
    );
    expect(res.status).toBe(403);
    expect(registerMocks.registerAskableWmDefinition).not.toHaveBeenCalled();
  });

  it('forwards compiledGraphJson to register', async () => {
    registerMocks.registerAskableWmDefinition.mockResolvedValue({
      ok: true,
      created: true,
      definition: sampleDef,
    });
    const graph = { schemaVersion: 1, compilerVersion: 'x', inputFormat: 'text', steps: [] };
    const res = await POST(
      postJson({
        tenantId: 't1',
        definitionKey: 'k1',
        definitionVersion: 'v1',
        compiledGraphJson: graph,
        compile: false,
      }),
    );
    expect(res.status).toBe(201);
    expect(registerMocks.registerAskableWmDefinition).toHaveBeenCalledWith(
      expect.objectContaining({ tenantId: 't1', compiledGraphJson: graph, compile: false }),
    );
  });

  it('returns 403 for SYSTEM workflowClass when system registration secret is set but header missing', async () => {
    vi.stubEnv('WORKFLOW_MANAGER_SYSTEM_DEFINITION_REGISTRATION_SECRET', 'wm-secret');
    const res = await POST(
      postJson({
        tenantId: 't1',
        definitionKey: 'sys-k',
        definitionVersion: 'v1',
        workflowClass: 'SYSTEM',
        compiledGraphJson: { schemaVersion: 1, compilerVersion: 'x', inputFormat: 'text', steps: [] },
        compile: false,
      }),
    );
    expect(res.status).toBe(403);
    expect(registerMocks.registerAskableWmDefinition).not.toHaveBeenCalled();
  });

  it('returns 403 for SYSTEM when header does not match secret', async () => {
    vi.stubEnv('WORKFLOW_MANAGER_SYSTEM_DEFINITION_REGISTRATION_SECRET', 'wm-secret');
    const res = await POST(
      postJson(
        {
          tenantId: 't1',
          definitionKey: 'sys-k',
          definitionVersion: 'v1',
          workflowClass: 'SYSTEM',
          compiledGraphJson: { schemaVersion: 1, compilerVersion: 'x', inputFormat: 'text', steps: [] },
          compile: false,
        },
        { 'X-WM-System-Registration': 'wrong' },
      ),
    );
    expect(res.status).toBe(403);
    expect(registerMocks.registerAskableWmDefinition).not.toHaveBeenCalled();
  });

  it('allows SYSTEM registration when header matches secret', async () => {
    vi.stubEnv('WORKFLOW_MANAGER_SYSTEM_DEFINITION_REGISTRATION_SECRET', 'wm-secret');
    registerMocks.registerAskableWmDefinition.mockResolvedValue({
      ok: true,
      created: true,
      definition: { ...sampleDef, workflowClass: 'SYSTEM' as const },
    });
    const graph = { schemaVersion: 1, compilerVersion: 'x', inputFormat: 'text', steps: [] };
    const res = await POST(
      postJson(
        {
          tenantId: 't1',
          definitionKey: 'sys-k',
          definitionVersion: 'v1',
          workflowClass: 'SYSTEM',
          registrationSource: 'test-suite',
          compiledGraphJson: graph,
          compile: false,
        },
        { 'X-WM-System-Registration': 'wm-secret' },
      ),
    );
    expect(res.status).toBe(201);
    expect(registerMocks.registerAskableWmDefinition).toHaveBeenCalledWith(
      expect.objectContaining({
        workflowClass: 'SYSTEM',
        registrationSource: 'test-suite',
        compiledGraphJson: graph,
      }),
    );
  });
});
