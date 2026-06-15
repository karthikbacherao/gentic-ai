/**
 * Wave 2 — operator workflow compile/register HTTP (P1X-4).
 *
 * Requires `WAVE2_OPERATOR_INTEGRATION=1`. Uses mocked WM HTTP; real dependency validation.
 */
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { NextRequest } from 'next/server';

const run = process.env.WAVE2_OPERATOR_INTEGRATION === '1';

const mockSession = {
  userId: 'wave2-user',
  tenantId: 'wave2-tenant',
  email: 'wave2@test.local',
};

vi.mock('@/lib/integrations/admin-session', () => ({
  resolveAdminSession: vi.fn(async () => mockSession),
}));

vi.mock('@/lib/admin/workflow-dependency-context', () => ({
  loadWorkflowDependencyContext: vi.fn(async () => ({
    connections: [],
    collections: [{ id: 'col-1', key: 'default', sourceDocumentCount: 0, sourceChunkCount: 0 }],
  })),
}));

vi.mock('@/lib/admin/service-urls', () => ({
  workflowManagerBaseUrl: () => 'http://wm.test',
  workflowManagerAuthHeaders: () => ({ Authorization: 'Bearer wm' }),
}));

vi.mock('@repo/database', () => ({
  default: {
    askableWmDefinition: { findMany: vi.fn(async () => []) },
  },
}));

const crmWorkflowGraph = {
  schemaVersion: 1,
  compilerVersion: 'test',
  inputFormat: 'markdown',
  policySnapshot: {},
  inputSchema: { kind: 'text' },
  outputSchema: { kind: 'text' },
  steps: [
    {
      stepId: 'crm_step',
      order: 0,
      kind: 'sequential',
      title: 'List CRM contacts',
      agentId: 'askable.integration.crm',
      task: { instructions: 'List contacts' },
    },
  ],
};

describe.skipIf(!run)('Wave 2 workflows API (integration)', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('compile action surfaces integration dependency errors to operator', async () => {
    vi.mocked(fetch).mockResolvedValue({
      ok: true,
      json: async () => ({
        graph: crmWorkflowGraph,
        diagnostics: [],
        correlationId: 'wave2-corr',
      }),
    } as Response);

    const { POST } = await import('@/app/api/askable/admin/workflows/route');
    const res = await POST(
      new NextRequest('http://localhost/api/askable/admin/workflows', {
        method: 'POST',
        body: JSON.stringify({
          action: 'compile',
          workflowSource: '# CRM workflow\nList top customers',
        }),
      }),
    );
    const json = await res.json();

    expect(res.status).toBe(422);
    expect(json.dependencyIssues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: 'integration_connection_required' }),
      ]),
    );
  });
});
