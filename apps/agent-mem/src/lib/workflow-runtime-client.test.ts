import { describe, expect, it, vi, beforeEach } from 'vitest';
import { startAgentRuntimeWorkflowEventIfConfigured } from './workflow-runtime-client';

describe('workflow-runtime-client', () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('returns false when runtime base URL is unset', async () => {
    vi.stubEnv('AGENT_MEM_WORKFLOW_RUNTIME_BASE_URL', '');
    vi.stubEnv('AGENT_MEM_WORKFLOW_RUNTIME_BEARER', '');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const ok = await startAgentRuntimeWorkflowEventIfConfigured({ eventType: 'mem.node.added' });
    expect(ok).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('submits to agent-runtime /jobs and returns true on accepted response', async () => {
    vi.stubEnv('AGENT_MEM_WORKFLOW_RUNTIME_BASE_URL', 'https://runtime.example');
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ accepted: true, jobId: 'job-1', statusUrl: '/jobs/job-1' }), {
        status: 202,
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const ok = await startAgentRuntimeWorkflowEventIfConfigured({ eventType: 'mem.node.added', tenantId: 't1' });
    expect(ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('/jobs');
    expect(init?.method).toBe('POST');
  });

  it('returns false when runtime returns non-OK', async () => {
    vi.stubEnv('AGENT_MEM_WORKFLOW_RUNTIME_BASE_URL', 'https://runtime.example');
    const fetchMock = vi.fn().mockResolvedValue(new Response('nope', { status: 500 }));
    vi.stubGlobal('fetch', fetchMock);

    const ok = await startAgentRuntimeWorkflowEventIfConfigured({ eventType: 'mem.node.added' });
    expect(ok).toBe(false);
  });
});

