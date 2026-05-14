import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createWorkflowManagerClientFromEnv,
  ensureWorkflowManagerMemoryDefinitionRegisteredIfConfigured,
  getWorkflowManagerDefinitionIfConfigured,
  getWorkflowManagerInstanceStatusIfConfigured,
  isAgentMemWorkflowManagerBaseUrlConfigured,
  isAgentMemWorkflowSkipRuntimeWhenWmConfigured,
  isAgentMemWorkflowSkipWebhookWhenWmConfigured,
  isAgentMemWorkflowWmStrictEgressEnabled,
  listWorkflowManagerDefinitionsIfConfigured,
  registerWorkflowDefinitionIfConfigured,
  startWorkflowManagerMemoryEventDurableLifecycleIfConfigured,
  startWorkflowManagerMemoryEventDurableIfConfigured,
  startWorkflowManagerMemoryEventIfConfigured,
} from './workflow-manager-client';

const v1InstanceBody = (id: string) =>
  JSON.stringify({ instance: { id, status: 'RUNNING', tenantId: 't1' }, deduped: false });

describe('workflow-manager-client', () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('returns null client when base URL is unset', () => {
    expect(createWorkflowManagerClientFromEnv()).toBeNull();
    expect(isAgentMemWorkflowManagerBaseUrlConfigured()).toBe(false);
  });

  it('reads W14 legacy egress skip flags from env', () => {
    vi.stubEnv('AGENT_MEM_WORKFLOW_MANAGER_BASE_URL', 'https://wm.example');
    expect(isAgentMemWorkflowManagerBaseUrlConfigured()).toBe(true);
    expect(isAgentMemWorkflowSkipRuntimeWhenWmConfigured()).toBe(false);
    expect(isAgentMemWorkflowSkipWebhookWhenWmConfigured()).toBe(false);
    vi.stubEnv('AGENT_MEM_WORKFLOW_SKIP_RUNTIME_WHEN_WM_CONFIGURED', '1');
    vi.stubEnv('AGENT_MEM_WORKFLOW_SKIP_WEBHOOK_WHEN_WM_CONFIGURED', 'true');
    expect(isAgentMemWorkflowSkipRuntimeWhenWmConfigured()).toBe(true);
    expect(isAgentMemWorkflowSkipWebhookWhenWmConfigured()).toBe(true);
  });

  it('reads WM strict egress flag from env', () => {
    expect(isAgentMemWorkflowWmStrictEgressEnabled()).toBe(false);
    vi.stubEnv('AGENT_MEM_WORKFLOW_WM_STRICT', 'yes');
    expect(isAgentMemWorkflowWmStrictEgressEnabled()).toBe(true);
  });

  it('starts memory event when WM v1 returns instance', async () => {
    vi.stubEnv('AGENT_MEM_WORKFLOW_MANAGER_BASE_URL', 'https://wm.example');
    const fetchMock = vi.fn().mockResolvedValue(new Response(v1InstanceBody('inst-1'), { status: 201 }));
    vi.stubGlobal('fetch', fetchMock);

    const ok = await startWorkflowManagerMemoryEventIfConfigured({
      eventType: 'mem.node.added',
      tenantId: 't1',
    });
    expect(ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('/api/v1/instances');
    expect(init.method).toBe('POST');
    const body = JSON.parse(String(init.body)) as { tenantId?: string; definitionKey?: string; registrationSource?: string };
    expect(body.tenantId).toBe('t1');
    expect(body.definitionKey).toBe('agent-mem.events.ingest');
    expect(body.registrationSource).toBe('agent-mem');
  });

  it('legacy API mode still calls memory-events:start', async () => {
    vi.stubEnv('AGENT_MEM_WORKFLOW_MANAGER_BASE_URL', 'https://wm.example');
    vi.stubEnv('AGENT_MEM_WORKFLOW_MANAGER_API_MODE', 'legacy');
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ instanceId: 'inst-legacy', accepted: true }), { status: 200 }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const ok = await startWorkflowManagerMemoryEventIfConfigured({ eventType: 'mem.node.added' });
    expect(ok).toBe(true);
    const [url] = fetchMock.mock.calls[0] as [string];
    expect(url).toContain('/v1/workflows/memory-events:start');
  });

  it('returns false when WM start is non-OK', async () => {
    vi.stubEnv('AGENT_MEM_WORKFLOW_MANAGER_BASE_URL', 'https://wm.example');
    const fetchMock = vi.fn().mockResolvedValue(new Response('nope', { status: 500 }));
    vi.stubGlobal('fetch', fetchMock);
    const ok = await startWorkflowManagerMemoryEventIfConfigured({
      eventType: 'mem.node.added',
      tenantId: 't1',
    });
    expect(ok).toBe(false);
  });

  it('sends X-WM-System-Registration on v1 when AGENT_MEM_WORKFLOW_MANAGER_SYSTEM_REGISTRATION_SECRET is set', async () => {
    vi.stubEnv('AGENT_MEM_WORKFLOW_MANAGER_BASE_URL', 'https://wm.example');
    vi.stubEnv('AGENT_MEM_WORKFLOW_MANAGER_SYSTEM_REGISTRATION_SECRET', 'shared-secret');
    const fetchMock = vi.fn().mockResolvedValue(new Response(v1InstanceBody('inst-hdr'), { status: 201 }));
    vi.stubGlobal('fetch', fetchMock);

    await startWorkflowManagerMemoryEventIfConfigured({
      eventType: 'mem.node.added',
      tenantId: 't1',
    });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const hdrs = new Headers(init.headers as HeadersInit);
    expect(hdrs.get('x-wm-system-registration')).toBe('shared-secret');
  });

  it('durable start retries and eventually succeeds (v1)', async () => {
    vi.stubEnv('AGENT_MEM_WORKFLOW_MANAGER_BASE_URL', 'https://wm.example');
    vi.stubEnv('AGENT_MEM_WORKFLOW_MANAGER_MAX_ATTEMPTS', '3');
    vi.stubEnv('AGENT_MEM_WORKFLOW_MANAGER_BASE_BACKOFF_MS', '1');
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response('nope', { status: 500 }))
      .mockResolvedValueOnce(new Response('nope', { status: 503 }))
      .mockResolvedValueOnce(new Response(v1InstanceBody('inst-durable'), { status: 201 }));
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
      inputPayloadJson?: { envelope?: { idempotencyKey?: string; attempt?: number; maxAttempts?: number } };
    };
    expect(body.inputPayloadJson?.envelope?.idempotencyKey).toContain('agent-mem:mem.node.added:t1:u1:n1');
    expect(body.inputPayloadJson?.envelope?.attempt).toBe(3);
    expect(body.inputPayloadJson?.envelope?.maxAttempts).toBe(3);
  });

  it('durable lifecycle can reconcile terminal instance status (v1)', async () => {
    vi.stubEnv('AGENT_MEM_WORKFLOW_MANAGER_BASE_URL', 'https://wm.example');
    vi.stubEnv('AGENT_MEM_WORKFLOW_MANAGER_MAX_ATTEMPTS', '1');
    vi.stubEnv('AGENT_MEM_WORKFLOW_MANAGER_RECONCILE_STATUS', 'true');
    vi.stubEnv('AGENT_MEM_WORKFLOW_MANAGER_STATUS_POLL_ATTEMPTS', '3');
    vi.stubEnv('AGENT_MEM_WORKFLOW_MANAGER_STATUS_POLL_INTERVAL_MS', '1');

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(v1InstanceBody('inst-42'), { status: 201 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ instance: { id: 'inst-42', status: 'RUNNING', tenantId: 't1' } } as const),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ instance: { id: 'inst-42', status: 'COMPLETED', tenantId: 't1' } } as const),
          { status: 200 },
        ),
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
    const [pollUrl] = fetchMock.mock.calls[1] as [string];
    expect(pollUrl).toContain('/api/v1/instances/inst-42');
    expect(pollUrl).toContain('tenantId=t1');
  });

  it('registers definition when WM v1 returns definition row', async () => {
    vi.stubEnv('AGENT_MEM_WORKFLOW_MANAGER_BASE_URL', 'https://wm.example');
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          definition: {
            id: 'def-1',
            tenantId: 'ten-a',
            definitionKey: 'mem.reinforce.rollup',
            definitionVersion: 'v1',
            status: 'DRAFT',
          },
          created: true,
        }),
        { status: 201 },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const out = await registerWorkflowDefinitionIfConfigured({
      tenantId: 'ten-a',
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
    expect(url).toContain('/api/v1/definitions');
    expect(init.method).toBe('POST');
    const regBody = JSON.parse(String(init.body)) as { registrationSource?: string };
    expect(regBody.registrationSource).toBe('agent-mem');
  });

  it('reads instance status when WM v1 returns nested instance', async () => {
    vi.stubEnv('AGENT_MEM_WORKFLOW_MANAGER_BASE_URL', 'https://wm.example');
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({ instance: { id: 'inst-2', status: 'RUNNING', tenantId: 't1' } } as const),
        { status: 200 },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);
    const out = await getWorkflowManagerInstanceStatusIfConfigured('inst-2', 't1');
    expect(out).toEqual({ instanceId: 'inst-2', status: 'running' });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('/api/v1/instances/inst-2');
    expect(url).toContain('tenantId=t1');
    expect(init.method).toBe('GET');
  });

  it('lists definitions when WM v1 returns definitions array', async () => {
    vi.stubEnv('AGENT_MEM_WORKFLOW_MANAGER_BASE_URL', 'https://wm.example');
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          definitions: [
            { id: 'd1', definitionKey: 'mem.a', definitionVersion: 'v1', status: 'PUBLISHED' },
            { id: 'd2', definitionKey: 'mem.b', definitionVersion: 'v2', status: 'DRAFT' },
          ],
        }),
        { status: 200 },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);
    const out = await listWorkflowManagerDefinitionsIfConfigured();
    expect(out).toEqual([
      { definitionId: 'd1', key: 'mem.a', version: 'v1', status: 'PUBLISHED' },
      { definitionId: 'd2', key: 'mem.b', version: 'v2', status: 'DRAFT' },
    ]);
  });

  it('gets one definition by key/version from v1 list', async () => {
    vi.stubEnv('AGENT_MEM_WORKFLOW_MANAGER_BASE_URL', 'https://wm.example');
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          definitions: [
            { id: 'd0', definitionKey: 'mem.other', definitionVersion: 'v9', status: 'DRAFT' },
            { id: 'd1', definitionKey: 'mem.a', definitionVersion: 'v1', status: 'PUBLISHED' },
          ],
        }),
        { status: 200 },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);
    const out = await getWorkflowManagerDefinitionIfConfigured('mem.a', 'v1');
    expect(out).toEqual({ definitionId: 'd1', key: 'mem.a', version: 'v1', status: 'PUBLISHED' });
    const [url] = fetchMock.mock.calls[0] as [string];
    expect(url).toContain('/api/v1/definitions');
  });

  it('registers memory-event definition once per process cache key (v1)', async () => {
    vi.stubEnv('AGENT_MEM_WORKFLOW_MANAGER_BASE_URL', 'https://wm.example');
    vi.stubEnv('AGENT_MEM_WORKFLOW_MANAGER_TENANT_ID', 'wm-test-tenant');
    vi.stubEnv('AGENT_MEM_WORKFLOW_MANAGER_MEM_EVENT_DEF_KEY', 'agent-mem.events.ingest.test');
    vi.stubEnv('AGENT_MEM_WORKFLOW_MANAGER_MEM_EVENT_DEF_VERSION', 'v1-test');
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          definition: {
            id: 'def-cache-1',
            tenantId: 'wm-test-tenant',
            definitionKey: 'agent-mem.events.ingest.test',
            definitionVersion: 'v1-test',
            status: 'PUBLISHED',
          },
          created: true,
        }),
        { status: 201 },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const a = await ensureWorkflowManagerMemoryDefinitionRegisteredIfConfigured('wm-test-tenant');
    const b = await ensureWorkflowManagerMemoryDefinitionRegisteredIfConfigured('wm-test-tenant');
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
