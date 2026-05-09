import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const runE2E = process.env.AGENT_MEM_E2E === '1';
const hasRedisUrl = !!(process.env.REDIS_URL?.trim() || process.env.AGENT_MEM_INTEGRATION_REDIS_URL?.trim());

async function waitForHealthy(baseUrl: string, timeoutMs = 45_000): Promise<void> {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const res = await fetch(`${baseUrl}/api/health/ready`);
      if (res.ok) return;
    } catch {
      // ignore until ready
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Timed out waiting for ${baseUrl}/api/health/ready`);
}

describe.skipIf(!runE2E || !hasRedisUrl)('agent-mem service flows (e2e)', () => {
  const port = 3600 + Math.floor(Math.random() * 200);
  const baseUrl = `http://127.0.0.1:${port}`;
  const apiToken = `e2e-token-${randomUUID()}`;
  const tenantId = `e2e-tenant-${randomUUID()}`;
  const userId = `e2e-user-${randomUUID()}`;
  const spaceName = 'session:short-term';
  let devServer: ChildProcessWithoutNullStreams | null = null;

  const authHeaders = {
    Authorization: `Bearer ${apiToken}`,
    'X-Tenant-Id': tenantId,
  };

  beforeAll(async () => {
    const redisUrl = process.env.AGENT_MEM_INTEGRATION_REDIS_URL?.trim() || process.env.REDIS_URL?.trim();
    devServer = spawn('npx', ['next', 'dev', '-p', String(port)], {
      cwd: process.cwd(),
      env: {
        ...process.env,
        REDIS_URL: redisUrl,
        AGENT_MEM_API_TOKEN: apiToken,
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    await waitForHealthy(baseUrl);
  }, 90_000);

  afterAll(async () => {
    if (devServer?.pid && !devServer.killed) devServer.kill('SIGTERM');
    await new Promise((r) => setTimeout(r, 300));
    if (devServer?.pid && !devServer.killed) devServer.kill('SIGKILL');
  });

  it('add → query → link → reinforce/suppress → sweep round-trip', async () => {
    // Add two nodes
    const addRes1 = await fetch(`${baseUrl}/api/mem/add`, {
      method: 'POST',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId,
        spaceName,
        nodeType: 'fact',
        content: { text: 'Paris is the capital of France' },
      }),
    });
    expect(addRes1.status).toBe(200);
    const n1 = await addRes1.json();
    expect(n1.id).toBeTruthy();

    const addRes2 = await fetch(`${baseUrl}/api/mem/add`, {
      method: 'POST',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId,
        spaceName,
        nodeType: 'fact',
        content: { text: 'Berlin is the capital of Germany' },
      }),
    });
    expect(addRes2.status).toBe(200);
    const n2 = await addRes2.json();
    expect(n2.id).toBeTruthy();

    // Keyed query should see at least one node
    const queryRes = await fetch(`${baseUrl}/api/mem/query`, {
      method: 'POST',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'keyed',
        userId,
        spaceName,
        query: 'capital of France',
        limit: 5,
      }),
    });
    expect(queryRes.status).toBe(200);
    const queryBody = await queryRes.json();
    expect(Array.isArray(queryBody.results)).toBe(true);
    const seenIds = new Set(queryBody.results.map((r: any) => r.node.id));
    expect(seenIds.has(n1.id)).toBe(true);

    // Create a link from n1 -> n2
    const linkRes = await fetch(`${baseUrl}/api/mem/link`, {
      method: 'POST',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tenantId,
        fromNodeId: n1.id,
        toNodeId: n2.id,
        relationType: 'related',
      }),
    });
    expect(linkRes.status).toBe(200);
    const link = await linkRes.json();
    expect(link.id).toBeTruthy();

    // Verify outgoing and incoming link inspection
    const outLinksRes = await fetch(`${baseUrl}/api/mem/node/${encodeURIComponent(n1.id)}/links?direction=outgoing`, {
      headers: authHeaders,
    });
    expect(outLinksRes.status).toBe(200);
    const outLinksBody = await outLinksRes.json();
    expect(outLinksBody.links.some((l: any) => l.id === link.id)).toBe(true);

    const inLinksRes = await fetch(`${baseUrl}/api/mem/node/${encodeURIComponent(n2.id)}/links?direction=incoming`, {
      headers: authHeaders,
    });
    expect(inLinksRes.status).toBe(200);
    const inLinksBody = await inLinksRes.json();
    expect(inLinksBody.links.some((l: any) => l.id === link.id)).toBe(true);

    // Reinforce then suppress the first node
    const reinforceRes = await fetch(`${baseUrl}/api/mem/reinforce`, {
      method: 'POST',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId,
        nodeId: n1.id,
        delta: 1.0,
      }),
    });
    expect(reinforceRes.status).toBe(200);

    const suppressRes = await fetch(`${baseUrl}/api/mem/suppress`, {
      method: 'POST',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId,
        nodeId: n1.id,
        suppressForSeconds: 60,
      }),
    });
    expect(suppressRes.status).toBe(200);

    // Kick a small recency-decay sweep for this user
    const sweepRes = await fetch(`${baseUrl}/api/mem/sweep/recency-decay`, {
      method: 'POST',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId,
        nodesBudget: 10,
        incremental: false,
      }),
    });
    expect(sweepRes.status).toBe(200);
    const sweepBody = await sweepRes.json();
    expect(sweepBody.examinedCount).toBeGreaterThan(0);

    // Delete all nodes for user and verify empty query result set
    const deleteRes = await fetch(`${baseUrl}/api/mem/user/${encodeURIComponent(userId)}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    expect(deleteRes.status).toBe(200);
    const deleteBody = await deleteRes.json();
    expect(deleteBody.userId).toBe(userId);
    expect(deleteBody.deletedNodes).toBeGreaterThanOrEqual(2);

    const postDeleteQueryRes = await fetch(`${baseUrl}/api/mem/query`, {
      method: 'POST',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'keyed',
        userId,
        spaceName,
        query: 'capital',
        limit: 5,
      }),
    });
    expect(postDeleteQueryRes.status).toBe(200);
    const postDeleteQueryBody = await postDeleteQueryRes.json();
    expect(Array.isArray(postDeleteQueryBody.results)).toBe(true);
    expect(postDeleteQueryBody.results).toHaveLength(0);
  });
});

