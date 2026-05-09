import { beforeEach, describe, expect, it, vi } from 'vitest';

const authOk = { tenantId: 't1', scopes: new Set<string>(['mem:*']), authKind: 'static' as const };

vi.mock('@/lib/mem-auth', () => ({
  requireMemRequestAuth: vi.fn(),
  requireMemScopes: vi.fn(),
}));
vi.mock('@/lib/mem-runtime', () => ({
  getMemRuntime: vi.fn(),
}));
vi.mock('@/lib/redis', () => ({
  getRedis: vi.fn(),
}));
vi.mock('@/lib/sweep-checkpoint-redis', () => ({
  loadSweepProgress: vi.fn(),
  loadLastSweepRun: vi.fn(),
}));
vi.mock('@/lib/workflow-manager-client', () => ({
  getWorkflowManagerMemoryDefinitionRegistrationStatus: vi.fn(),
}));

import { requireMemRequestAuth, requireMemScopes } from '@/lib/mem-auth';
import { getMemRuntime } from '@/lib/mem-runtime';
import { loadLastSweepRun, loadSweepProgress } from '@/lib/sweep-checkpoint-redis';
import { getWorkflowManagerMemoryDefinitionRegistrationStatus } from '@/lib/workflow-manager-client';
import { GET as getOverview } from '@/app/api/mem/operator/overview/route';

describe('operator overview route', () => {
  beforeEach(() => {
    vi.mocked(requireMemRequestAuth).mockReset();
    vi.mocked(requireMemScopes).mockReset();
    vi.mocked(getMemRuntime).mockReset();
    vi.mocked(loadLastSweepRun).mockReset();
    vi.mocked(loadSweepProgress).mockReset();
    vi.mocked(getWorkflowManagerMemoryDefinitionRegistrationStatus).mockReset();

    vi.mocked(requireMemRequestAuth).mockReturnValue(authOk);
    vi.mocked(requireMemScopes).mockReturnValue(null);
    vi.mocked(getMemRuntime).mockReturnValue({
      repo: {
        listNodesInSpace: vi.fn().mockResolvedValue([
          {
            id: '11111111-1111-4111-8111-111111111111',
            tenantId: 't1',
            userId: 'u1',
            agentId: null,
            spaceName: 'session:short-term',
            nodeType: 'fact',
            content: { text: 'hello world' },
            tags: ['topic:test'],
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
            eventTime: '2026-01-01T00:00:00.000Z',
            source: { type: 'test', provenance: [] },
            scores: { relevanceBase: 0, recency: 1, reinforcement: 0, suppression: 1.5, quality: 0.5 },
            policy: { piiClass: 'unset', retentionClass: 'default', accessTier: 'standard' },
            schemaVersion: 'v1',
          },
        ]),
      },
      policy: {} as never,
      spaces: {} as never,
    } as never);
    vi.mocked(loadLastSweepRun).mockResolvedValue(null);
    vi.mocked(loadSweepProgress).mockResolvedValue(null);
    vi.mocked(getWorkflowManagerMemoryDefinitionRegistrationStatus).mockReturnValue({
      wmConfigured: true,
      definitionKey: 'agent-mem.events.ingest',
      definitionVersion: 'v1',
      registrationCached: true,
    });
  });

  it('returns aggregate payload including suppression rows', async () => {
    const req = new Request('http://x/api/mem/operator/overview?userId=u1&spaceName=session:short-term');
    const res = await getOverview(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.scope.userId).toBe('u1');
    expect(body.suppressionAudit.suppressedCount).toBeGreaterThanOrEqual(1);
    expect(body.workflow.workflowManager.definitionVersion).toBe('v1');
    expect(body.scope.filters.nodeType).toBeNull();
  });

  it('returns CSV for suppression audit export', async () => {
    const req = new Request(
      'http://x/api/mem/operator/overview?userId=u1&spaceName=session:short-term&format=csv&nodeType=fact',
    );
    const res = await getOverview(req);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/csv');
    const text = await res.text();
    expect(text).toContain('nodeId,nodeType,updatedAt,suppressionScore,suppressUntil,tags,preview');
  });
});

