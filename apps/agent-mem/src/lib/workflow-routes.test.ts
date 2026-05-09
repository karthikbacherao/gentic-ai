import { beforeEach, describe, expect, it, vi } from 'vitest';

const authOk = { tenantId: 't1', scopes: new Set<string>(['mem:*']), authKind: 'static' as const };

vi.mock('@/lib/mem-auth', () => ({
  requireMemRequestAuth: vi.fn(),
  requireMemScopes: vi.fn(),
}));
vi.mock('@/lib/workflow-manager-client', () => ({
  listWorkflowManagerDefinitionsIfConfigured: vi.fn(),
  getWorkflowManagerDefinitionIfConfigured: vi.fn(),
  getWorkflowManagerInstanceStatusIfConfigured: vi.fn(),
  ensureWorkflowManagerMemoryDefinitionRegisteredIfConfigured: vi.fn(),
  getWorkflowManagerMemoryDefinitionRegistrationStatus: vi.fn(),
}));

import { requireMemRequestAuth, requireMemScopes } from '@/lib/mem-auth';
import {
  ensureWorkflowManagerMemoryDefinitionRegisteredIfConfigured,
  getWorkflowManagerDefinitionIfConfigured,
  getWorkflowManagerInstanceStatusIfConfigured,
  getWorkflowManagerMemoryDefinitionRegistrationStatus,
  listWorkflowManagerDefinitionsIfConfigured,
} from '@/lib/workflow-manager-client';
import { GET as getDefinitions } from '@/app/api/mem/workflow/definitions/route';
import { GET as getDefinition } from '@/app/api/mem/workflow/definition/[key]/[version]/route';
import { GET as getInstance } from '@/app/api/mem/workflow/instance/[id]/route';
import { GET as getSweepStatus, POST as postSweepStatus } from '@/app/api/mem/sweep/status/route';

describe('workflow debug routes', () => {
  beforeEach(() => {
    vi.mocked(requireMemRequestAuth).mockReset();
    vi.mocked(requireMemScopes).mockReset();
    vi.mocked(listWorkflowManagerDefinitionsIfConfigured).mockReset();
    vi.mocked(getWorkflowManagerDefinitionIfConfigured).mockReset();
    vi.mocked(getWorkflowManagerInstanceStatusIfConfigured).mockReset();
    vi.mocked(ensureWorkflowManagerMemoryDefinitionRegisteredIfConfigured).mockReset();
    vi.mocked(getWorkflowManagerMemoryDefinitionRegistrationStatus).mockReset();

    vi.mocked(requireMemRequestAuth).mockReturnValue(authOk);
    vi.mocked(requireMemScopes).mockReturnValue(null);
  });

  it('GET /workflow/definitions returns definitions', async () => {
    vi.mocked(listWorkflowManagerDefinitionsIfConfigured).mockResolvedValue([
      { definitionId: 'd1', key: 'mem.a', version: 'v1', status: 'active' },
    ]);
    const res = await getDefinitions(new Request('http://x/api'));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.definitions).toHaveLength(1);
  });

  it('GET /workflow/definition/:key/:version returns detail', async () => {
    vi.mocked(getWorkflowManagerDefinitionIfConfigured).mockResolvedValue({
      definitionId: 'd1',
      key: 'mem.a',
      version: 'v1',
      status: 'active',
    });
    const res = await getDefinition(new Request('http://x/api'), {
      params: Promise.resolve({ key: 'mem.a', version: 'v1' }),
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.definition.key).toBe('mem.a');
  });

  it('GET /workflow/instance/:id returns status', async () => {
    vi.mocked(getWorkflowManagerInstanceStatusIfConfigured).mockResolvedValue({
      instanceId: 'inst-1',
      status: 'running',
    });
    const res = await getInstance(new Request('http://x/api'), {
      params: Promise.resolve({ id: 'inst-1' }),
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status.status).toBe('running');
  });

  it('GET /sweep/status returns posture block', async () => {
    vi.mocked(getWorkflowManagerMemoryDefinitionRegistrationStatus).mockReturnValue({
      wmConfigured: true,
      definitionKey: 'agent-mem.events.ingest',
      definitionVersion: 'v1',
      registrationCached: false,
    });
    const res = await getSweepStatus(new Request('http://x/api'));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.workflowManager.definitionVersion).toBe('v1');
  });

  it('POST /sweep/status primes definition and returns status', async () => {
    vi.mocked(ensureWorkflowManagerMemoryDefinitionRegisteredIfConfigured).mockResolvedValue(true);
    vi.mocked(getWorkflowManagerMemoryDefinitionRegistrationStatus).mockReturnValue({
      wmConfigured: true,
      definitionKey: 'agent-mem.events.ingest',
      definitionVersion: 'v1',
      registrationCached: true,
    });
    const res = await postSweepStatus(new Request('http://x/api', { method: 'POST' }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.primed).toBe(true);
    expect(body.workflowManager.registrationCached).toBe(true);
  });
});
