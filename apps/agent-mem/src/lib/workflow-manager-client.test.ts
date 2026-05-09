import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createWorkflowManagerClientFromEnv,
  ensureWorkflowManagerMemoryDefinitionRegisteredIfConfigured,
  getWorkflowManagerDefinitionIfConfigured,
  getWorkflowManagerInstanceStatusIfConfigured,
  listWorkflowManagerDefinitionsIfConfigured,
  registerWorkflowDefinitionIfConfigured,
  startWorkflowManagerMemoryEventDurableLifecycleIfConfigured,
  startWorkflowManagerMemoryEventDurableIfConfigured,
  startWorkflowManagerMemoryEventIfConfigured,
} from './workflow-manager-client';

describe('workflow-manager-client', () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('returns null client when base URL is unset', () => {
    expect(createWorkflowManagerClientFromEnv()).toBeNull();
  });

  it('starts memory event when WM endpoint returns accepted response', async () => {
    vi.stubEnv('AGENT_MEM_WORKFLOW_MANAGER_BASE_URL', 'https://wm.example');
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ instanceId: 'inst-1', accepted: true }), { status: 200 }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const ok = await startWorkflowManagerMemoryEventIfConfigured({ eventType: 'mem.node.added' });
    expect(ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('/v1/workflows/memory-events:start');
    expect(init.method).toBe('POST');
  });

  it('returns false when WM start is non-OK', async () => {
    vi.stubEnv('AGENT_MEM_WORKFLOW_MANAGER_BASE_URL', 'https://wm.example');
    const fetchMock = vi.fn().mockResolvedValue(new Response('nope', { status: 500 }));
    vi.stubGlobal('fetch', fetchMock);
    const ok = await startWorkflowManagerMemoryEventIfConfigured({ eventType: 'mem.node.added' });
    expect(ok).toBe(false);
  });

  it('durable start retries and eventually succeeds', async () => {
    vi.stubEnv('AGENT_MEM_WORKFLOW_MANAGER_BASE_URL', 'https://wm.example');
    vi.stubEnv('AGENT_MEM_WORKFLOW_MANAGER_MAX_ATTEMPTS', '3');
    vi.stubEnv('AGENT_MEM_WORKFLOW_MANAGER_BASE_BACKOFF_MS', '1');
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response('nope', { status: 500 }))
      .mockResolvedValueOnce(new Response('nope', { status: 503 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ instanceId: 'inst-durable', accepted: true }), { status: 200 }),
      );
    vi.stubGlobal('fetch', fetchMock);

    const ok = await startWorkflowManagerMemoryEventDurableIfConfigured({
      eventType: 'mem.node.added',
      tenantId: 't1',
      userId: 'u1',
      nodeId: 'n1',
    });

    expect(ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    const [, init] = fetchMock.mock.calls[2] as [string, RequestInit];
    const body = JSON.parse(String(init.body)) as {
      envelope?: { idempotencyKey?: string; attempt?: number; maxAttempts?: number };
    };
    expect(body.envelope?.idempotencyKey).toContain('agent-mem:mem.node.added:t1:u1:n1');
    expect(body.envelope?.attempt).toBe(3);
    expect(body.envelope?.maxAttempts).toBe(3);
  });

  it('durable lifecycle can reconcile terminal instance status', async () => {
    vi.stubEnv('AGENT_MEM_WORKFLOW_MANAGER_BASE_URL', 'https://wm.example');
    vi.stubEnv('AGENT_MEM_WORKFLOW_MANAGER_MAX_ATTEMPTS', '1');
    vi.stubEnv('AGENT_MEM_WORKFLOW_MANAGER_RECONCILE_STATUS', 'true');
    vi.stubEnv('AGENT_MEM_WORKFLOW_MANAGER_STATUS_POLL_ATTEMPTS', '3');
    vi.stubEnv('AGENT_MEM_WORKFLOW_MANAGER_STATUS_POLL_INTERVAL_MS', '1');

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ instanceId: 'inst-42', accepted: true }), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ instanceId: 'inst-42', status: 'running' }), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ instanceId: 'inst-42', status: 'completed' }), { status: 200 }),
      );
    vi.stubGlobal('fetch', fetchMock);

    const out = await startWorkflowManagerMemoryEventDurableLifecycleIfConfigured({
      eventType: 'mem.node.added',
      tenantId: 't1',
    });
    expect(out).toEqual({
      configured: true,
      accepted: true,
      attempts: 1,
      instanceId: 'inst-42',
      terminalStatus: 'completed',
    });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('registers definition when WM endpoint returns metadata', async () => {
    vi.stubEnv('AGENT_MEM_WORKFLOW_MANAGER_BASE_URL', 'https://wm.example');
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          definitionId: 'def-1',
          key: 'mem.reinforce.rollup',
          version: 'v1',
        }),
        { status: 200 },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const out = await registerWorkflowDefinitionIfConfigured({
      key: 'mem.reinforce.rollup',
      version: 'v1',
      displayName: 'Mem Reinforce Rollup',
      steps: [{ id: 'step1', kind: 'noop' }],
    });

    expect(out).toEqual({
      definitionId: 'def-1',
      key: 'mem.reinforce.rollup',
      version: 'v1',
    });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('/v1/workflows/definitions:register');
    expect(init.method).toBe('POST');
  });

  it('reads instance status when WM endpoint returns shape', async () => {
    vi.stubEnv('AGENT_MEM_WORKFLOW_MANAGER_BASE_URL', 'https://wm.example');
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ instanceId: 'inst-2', status: 'running' }), { status: 200 }),
    );
    vi.stubGlobal('fetch', fetchMock);
    const out = await getWorkflowManagerInstanceStatusIfConfigured('inst-2');
    expect(out).toEqual({ instanceId: 'inst-2', status: 'running' });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('/v1/workflows/instances/inst-2');
    expect(init.method).toBe('GET');
  });

  it('lists definitions when WM endpoint returns items', async () => {
    vi.stubEnv('AGENT_MEM_WORKFLOW_MANAGER_BASE_URL', 'https://wm.example');
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          items: [
            { definitionId: 'd1', key: 'mem.a', version: 'v1', status: 'active' },
            { definitionId: 'd2', key: 'mem.b', version: 'v2' },
          ],
        }),
        { status: 200 },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);
    const out = await listWorkflowManagerDefinitionsIfConfigured();
    expect(out).toEqual([
      { definitionId: 'd1', key: 'mem.a', version: 'v1', status: 'active' },
      { definitionId: 'd2', key: 'mem.b', version: 'v2' },
    ]);
  });

  it('gets one definition by key/version', async () => {
    vi.stubEnv('AGENT_MEM_WORKFLOW_MANAGER_BASE_URL', 'https://wm.example');
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ definitionId: 'd1', key: 'mem.a', version: 'v1', status: 'active' }), {
        status: 200,
      }),
    );
    vi.stubGlobal('fetch', fetchMock);
    const out = await getWorkflowManagerDefinitionIfConfigured('mem.a', 'v1');
    expect(out).toEqual({ definitionId: 'd1', key: 'mem.a', version: 'v1', status: 'active' });
    const [url] = fetchMock.mock.calls[0] as [string];
    expect(url).toContain('/v1/workflows/definitions/mem.a/versions/v1');
  });

  it('registers memory-event definition once per process cache key', async () => {
    vi.stubEnv('AGENT_MEM_WORKFLOW_MANAGER_BASE_URL', 'https://wm.example');
    vi.stubEnv('AGENT_MEM_WORKFLOW_MANAGER_MEM_EVENT_DEF_KEY', 'agent-mem.events.ingest.test');
    vi.stubEnv('AGENT_MEM_WORKFLOW_MANAGER_MEM_EVENT_DEF_VERSION', 'v1-test');
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          definitionId: 'def-cache-1',
          key: 'agent-mem.events.ingest.test',
          version: 'v1-test',
        }),
        { status: 200 },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const a = await ensureWorkflowManagerMemoryDefinitionRegisteredIfConfigured();
    const b = await ensureWorkflowManagerMemoryDefinitionRegisteredIfConfigured();
    expect(a).toBe(true);
    expect(b).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('treats WM-not-configured as successful no-op for definition preflight', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const ok = await ensureWorkflowManagerMemoryDefinitionRegisteredIfConfigured();
    expect(ok).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
