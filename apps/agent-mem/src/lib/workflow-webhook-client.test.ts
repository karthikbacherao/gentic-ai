import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { postWorkflowWebhookIfConfigured } from './workflow-webhook-client';

describe('postWorkflowWebhookIfConfigured', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('does not call fetch when URL unset', async () => {
    await postWorkflowWebhookIfConfigured({ eventType: 'mem.node.added' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('POSTs JSON and returns on 200', async () => {
    vi.stubEnv('AGENT_MEM_WORKFLOW_WEBHOOK_URL', 'https://wm.example/workflows/ingest');
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 200 }));

    await postWorkflowWebhookIfConfigured({ eventType: 'mem.node.added', tenantId: 't1' });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0]!;
    expect(init?.method).toBe('POST');
    expect(init?.headers).toMatchObject({
      'Content-Type': 'application/json',
    });
    expect(String(init?.body)).toContain('mem.node.added');
  });

  it('retries on 503 when AGENT_MEM_WORKFLOW_WEBHOOK_RETRIES > 0', async () => {
    vi.stubEnv('AGENT_MEM_WORKFLOW_WEBHOOK_URL', 'https://wm.example/hook');
    vi.stubEnv('AGENT_MEM_WORKFLOW_WEBHOOK_RETRIES', '2');
    fetchMock
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(new Response(null, { status: 200 }));

    await postWorkflowWebhookIfConfigured({ ok: true });

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('does not retry on 401', async () => {
    vi.stubEnv('AGENT_MEM_WORKFLOW_WEBHOOK_URL', 'https://wm.example/hook');
    vi.stubEnv('AGENT_MEM_WORKFLOW_WEBHOOK_RETRIES', '3');
    fetchMock.mockResolvedValue(new Response(null, { status: 401 }));

    await postWorkflowWebhookIfConfigured({ x: 1 });

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
