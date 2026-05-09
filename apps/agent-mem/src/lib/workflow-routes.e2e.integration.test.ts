import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const runE2E = process.env.AGENT_MEM_E2E === '1';

async function waitForHealthy(baseUrl: string, timeoutMs = 45_000): Promise<void> {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const res = await fetch(`${baseUrl}/api/health`);
      if (res.ok) return;
    } catch {
      // server not ready yet
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Timed out waiting for ${baseUrl}/api/health`);
}

describe.skipIf(!runE2E)('workflow routes (e2e integration)', () => {
  const port = 3300 + Math.floor(Math.random() * 200);
  const baseUrl = `http://127.0.0.1:${port}`;
  const apiToken = `e2e-token-${randomUUID()}`;
  const tenantId = `e2e-tenant-${randomUUID()}`;
  let devServer: ChildProcessWithoutNullStreams | null = null;

  const authHeaders = {
    Authorization: `Bearer ${apiToken}`,
    'X-Tenant-Id': tenantId,
  };

  beforeAll(async () => {
    devServer = spawn('npx', ['next', 'dev', '-p', String(port)], {
      cwd: process.cwd(),
      env: {
        ...process.env,
        REDIS_URL: process.env.REDIS_URL || 'redis://127.0.0.1:6379',
        AGENT_MEM_API_TOKEN: apiToken,
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    await waitForHealthy(baseUrl);
  }, 60_000);

  afterAll(async () => {
    if (devServer?.pid && !devServer.killed) devServer.kill('SIGTERM');
    await new Promise((r) => setTimeout(r, 300));
    if (devServer?.pid && !devServer.killed) devServer.kill('SIGKILL');
  });

  it('GET workflow definitions returns unconfigured posture by default', async () => {
    const res = await fetch(`${baseUrl}/api/mem/workflow/definitions`, { headers: authHeaders });
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.configured).toBe(false);
    expect(body.definitions).toBeNull();
  });

  it('GET workflow definition by key/version returns unconfigured posture', async () => {
    const res = await fetch(`${baseUrl}/api/mem/workflow/definition/mem.events/v1`, { headers: authHeaders });
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.configured).toBe(false);
    expect(body.definition).toBeNull();
  });

  it('GET workflow instance by id returns unconfigured posture', async () => {
    const res = await fetch(`${baseUrl}/api/mem/workflow/instance/inst-123`, { headers: authHeaders });
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.configured).toBe(false);
    expect(body.status).toBeNull();
  });

  it('POST sweep status primes and returns workflow manager posture', async () => {
    const res = await fetch(`${baseUrl}/api/mem/sweep/status`, {
      method: 'POST',
      headers: authHeaders,
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.primed).toBe(true);
    expect(body.workflowManager.wmConfigured).toBe(false);
  });
});
