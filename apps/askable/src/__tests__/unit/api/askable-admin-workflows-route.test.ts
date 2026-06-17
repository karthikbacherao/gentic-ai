/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 */

import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { NextRequest } from 'next/server';

const mockSession = {
  userId: 'user-1',
  tenantId: 'tenant-1',
  email: 'ops@example.com',
};

const loadWorkflowDependencyContext = vi.fn();

vi.mock('@/lib/integrations/admin-session', () => ({
  resolveAdminSession: vi.fn(() => Promise.resolve(mockSession)),
}));

vi.mock('@/lib/admin/workflow-dependency-context', () => ({
  loadWorkflowDependencyContext: (...args: unknown[]) => loadWorkflowDependencyContext(...args),
}));

vi.mock('@/lib/admin/service-urls', () => ({
  workflowManagerBaseUrl: () => 'http://wm.test',
  workflowManagerAuthHeaders: () => ({ Authorization: 'Bearer wm' }),
}));

vi.mock('@repo/database', () => ({
  default: {
    askableWmDefinition: {
      findMany: vi.fn(async () => []),
    },
  },
}));

import prisma from '@repo/database';

const emailWorkflowGraph = {
  schemaVersion: 1,
  compilerVersion: 'test',
  inputFormat: 'markdown',
  policySnapshot: {},
  inputSchema: { kind: 'text' },
  outputSchema: { kind: 'text' },
  steps: [
    {
      stepId: 'notify',
      order: 0,
      kind: 'sequential',
      title: 'Email team',
      agentId: 'askable.integration.email',
      task: { instructions: 'Send summary email' },
    },
  ],
};

describe('/api/askable/admin/workflows', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.clearAllMocks();
    loadWorkflowDependencyContext.mockResolvedValue({
      connections: [],
      collections: [],
    });
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('GET lists tenant workflows from database scoped to session tenantId', async () => {
    const tenantRow = {
      id: 'def-tenant-1',
      tenantId: 'tenant-1',
      definitionKey: 'tenant.notify',
      definitionVersion: '1.0.0',
      workflowClass: 'TENANT',
      status: 'PUBLISHED',
      policySnapshotHash: 'abc123',
      sourceMarkdown: '# Workflow',
      createdAt: new Date('2026-06-01'),
      updatedAt: new Date('2026-06-01'),
    };
    const systemRow = {
      ...tenantRow,
      id: 'def-system',
      definitionKey: 'knowledge.ingest.page',
      workflowClass: 'SYSTEM',
    };

    vi.mocked(prisma.askableWmDefinition.findMany).mockResolvedValue([
      tenantRow,
      systemRow,
    ] as never);

    const { GET } = await import('@/app/api/askable/admin/workflows/route');
    const res = await GET(new NextRequest('http://localhost/api/askable/admin/workflows'));
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.source).toBe('database');
    expect(json.definitions).toHaveLength(1);
    expect(json.definitions[0]).toMatchObject({
      definitionKey: 'tenant.notify',
      definitionVersion: '1.0.0',
      tenantId: 'tenant-1',
    });
    expect(prisma.askableWmDefinition.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { tenantId: 'tenant-1', workflowClass: 'TENANT' },
      }),
    );
    expect(fetch).not.toHaveBeenCalled();
  });

  it('POST compile returns 422 with dependencyIssues when integrations missing', async () => {
    vi.mocked(fetch).mockResolvedValue({
      ok: true,
      json: async () => ({
        graph: emailWorkflowGraph,
        diagnostics: [],
        correlationId: 'corr-1',
        model: 'test-model',
      }),
    } as Response);

    const { POST } = await import('@/app/api/askable/admin/workflows/route');
    const res = await POST(
      new NextRequest('http://localhost/api/askable/admin/workflows', {
        method: 'POST',
        body: JSON.stringify({
          action: 'compile',
          workflowSource: '# Workflow\nSend email',
        }),
      }),
    );
    const json = await res.json();

    expect(res.status).toBe(422);
    expect(json.success).toBe(false);
    expect(json.dependencyIssues?.some((i: { code: string }) => i.code === 'integration_connection_required')).toBe(
      true,
    );
  });

  it('POST register blocks when compiled graph fails dependency validation', async () => {
    vi.mocked(fetch)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          graph: emailWorkflowGraph,
          diagnostics: [],
        }),
      } as Response);

    const { POST } = await import('@/app/api/askable/admin/workflows/route');
    const res = await POST(
      new NextRequest('http://localhost/api/askable/admin/workflows', {
        method: 'POST',
        body: JSON.stringify({
          action: 'register',
          definitionKey: 'tenant.notify',
          definitionVersion: '1.0.0',
          workflowSource: '# Workflow\nSend email',
        }),
      }),
    );
    const json = await res.json();

    expect(res.status).toBe(422);
    expect(json.dependencyIssues?.length).toBeGreaterThan(0);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('POST register succeeds when dependencies are satisfied', async () => {
    loadWorkflowDependencyContext.mockResolvedValue({
      connections: [{ id: 'email-1', vendor: 'sendgrid', status: 'ACTIVE', hasProfile: true }],
      collections: [],
    });

    vi.mocked(fetch)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          graph: emailWorkflowGraph,
          diagnostics: [],
        }),
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => ({ success: true, definitionKey: 'tenant.notify' }),
      } as Response);

    const { POST } = await import('@/app/api/askable/admin/workflows/route');
    const res = await POST(
      new NextRequest('http://localhost/api/askable/admin/workflows', {
        method: 'POST',
        body: JSON.stringify({
          action: 'register',
          definitionKey: 'tenant.notify',
          definitionVersion: '1.0.0',
          workflowSource: '# Workflow\nSend email',
        }),
      }),
    );
    const json = await res.json();

    expect(res.status).toBe(201);
    expect(json.success).toBe(true);
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});
