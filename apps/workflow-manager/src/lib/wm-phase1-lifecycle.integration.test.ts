/**
 * **Phase 1 HTTP + DB integration** — real **`@repo/database`** Prisma client and real App Router handlers
 * for **`/api/v1/instances`** and **`/api/v1/workflow-completions`** (no Prisma mocks).
 *
 * Requires **`DATABASE_URL`** and **`WM_PHASE1_INTEGRATION=1`**. Skipped in default CI.
 * If **`WORKFLOW_MANAGER_API_TOKEN`** (and/or JWT auth) is set in the environment, requests send the matching
 * **`Authorization: Bearer`** header. **`WORKFLOW_MANAGER_MUTATING_TENANT_IDS`** must allow the test tenant
 * (use a unique tenant id and unset the allowlist, or include that tenant in the list).
 */
import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import prisma from '@repo/database';
import { compiledWorkflowGraphSchema } from '@repo/lib/gentic/wm';
import { registerAskableWmDefinition } from '@/lib/wm-register-definition';
import { getWorkflowManagerApiToken } from '@/lib/env';
import { GET as getInstances, POST as postInstances } from '@/app/api/v1/instances/route';
import { GET as getInstanceById } from '@/app/api/v1/instances/[instanceId]/route';
import { POST as postWorkflowCompletions } from '@/app/api/v1/workflow-completions/route';

const run = process.env.WM_PHASE1_INTEGRATION === '1' && Boolean(process.env.DATABASE_URL?.trim());

function authHeaders(): Record<string, string> {
  const t = getWorkflowManagerApiToken();
  return t ? { Authorization: `Bearer ${t}` } : {};
}

function postJson(url: string, body: unknown, extra?: Record<string, string>) {
  return new NextRequest(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders(), ...extra },
    body: JSON.stringify(body),
  });
}

type Created = { instanceId: string; definitionId: string };
const created: Created[] = [];

afterAll(async () => {
  for (const { instanceId, definitionId } of created) {
    await prisma.askableWmTransition.deleteMany({ where: { instanceId } });
    await prisma.askableWmInstance.deleteMany({ where: { id: instanceId } });
    await prisma.askableWmDefinition.delete({ where: { id: definitionId } }).catch(() => undefined);
  }
  created.length = 0;
});

describe.skipIf(!run)('WM Phase 1 lifecycle (integration)', () => {
  const suffix = randomUUID().replace(/-/g, '').slice(0, 12);
  const tenantId = `wmP1Int_${suffix}`;
  const definitionKey = `p1.int.key.${suffix}`;
  const definitionVersion = `v-${suffix}`;

  it('registers a bind-only definition, starts an instance via POST /instances, and GET returns transitions', async () => {
    const graph = compiledWorkflowGraphSchema.parse({
      schemaVersion: 1,
      compilerVersion: 'wm-p1-integration',
      inputFormat: 'text',
      steps: [
        { stepId: 'step_a', order: 0, kind: 'sequential', title: 'a' },
        { stepId: 'step_b', order: 1, kind: 'sequential', title: 'b' },
      ],
    });

    const reg = await registerAskableWmDefinition({
      tenantId,
      definitionKey,
      definitionVersion,
      compile: false,
      compiledGraphJson: graph,
      registrationSource: 'wm-phase1-integration-test',
    });
    expect(reg.ok).toBe(true);
    if (!reg.ok) throw new Error('register failed');
    const definitionId = reg.definition.id;

    const startRes = await postInstances(
      postJson('http://localhost/api/v1/instances', {
        tenantId,
        definitionKey,
        definitionVersion,
        userId: 'wm-p1-integration',
        registrationSource: 'wm-phase1-integration-test',
      }),
    );
    expect(startRes.status).toBe(200);
    const startJson = (await startRes.json()) as { instance: { id: string } };
    const instanceId = startJson.instance.id;
    created.push({ instanceId, definitionId });

    const getRes = await getInstanceById(
      new NextRequest(
        `http://localhost/api/v1/instances/${encodeURIComponent(instanceId)}?tenantId=${encodeURIComponent(tenantId)}`,
        { headers: { ...authHeaders() } },
      ),
      { params: Promise.resolve({ instanceId }) },
    );
    expect(getRes.status).toBe(200);
    const detail = (await getRes.json()) as {
      instance: { id: string; currentStepId: string | null; status: string };
      transitions: Array<{ seq: number; type: string; stepId: string | null }>;
    };
    expect(detail.instance.id).toBe(instanceId);
    expect(detail.instance.status).toBe('RUNNING');
    expect(detail.instance.currentStepId).toBe('step_a');
    const types = detail.transitions.map((t) => t.type);
    expect(types).toContain('INSTANCE_CREATED');
    expect(types).toContain('STEP_ENQUEUED');

    const listRes = await getInstances(
      new NextRequest(
        `http://localhost/api/v1/instances?tenantId=${encodeURIComponent(tenantId)}&limit=50`,
        { headers: { ...authHeaders() } },
      ),
    );
    expect(listRes.status).toBe(200);
    const listJson = (await listRes.json()) as { instances: Array<{ id: string; definitionKey: string }> };
    expect(listJson.instances.some((i) => i.id === instanceId && i.definitionKey === definitionKey)).toBe(true);
  });

  it('POST /instances returns deduped when Idempotency-Key matches an existing instance', async () => {
    const graph = compiledWorkflowGraphSchema.parse({
      schemaVersion: 1,
      compilerVersion: 'wm-p1-integration',
      inputFormat: 'text',
      steps: [{ stepId: 'only', order: 0, kind: 'sequential', title: 'only' }],
    });

    const s2 = randomUUID().replace(/-/g, '').slice(0, 12);
    const t2 = `wmP1Int_${s2}`;
    const k2 = `p1.int.dedupe.${s2}`;
    const v2 = `v-${s2}`;

    const reg = await registerAskableWmDefinition({
      tenantId: t2,
      definitionKey: k2,
      definitionVersion: v2,
      compile: false,
      compiledGraphJson: graph,
      registrationSource: 'wm-phase1-integration-test',
    });
    expect(reg.ok).toBe(true);
    if (!reg.ok) throw new Error('register failed');
    const definitionId = reg.definition.id;

    const idem = `wm-p1-int-dedupe-${s2}`;
    const body = {
      tenantId: t2,
      definitionKey: k2,
      definitionVersion: v2,
      userId: 'wm-p1-integration',
    };

    const first = await postInstances(
      new NextRequest('http://localhost/api/v1/instances', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idem, ...authHeaders() },
        body: JSON.stringify(body),
      }),
    );
    expect(first.status).toBe(200);
    const j1 = (await first.json()) as { instance: { id: string }; deduped?: boolean };
    expect(j1.deduped).toBeUndefined();
    const instanceId = j1.instance.id;
    created.push({ instanceId, definitionId });

    const second = await postInstances(
      new NextRequest('http://localhost/api/v1/instances', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idem, ...authHeaders() },
        body: JSON.stringify(body),
      }),
    );
    expect(second.status).toBe(200);
    const j2 = (await second.json()) as { instance: { id: string }; deduped?: boolean };
    expect(j2.deduped).toBe(true);
    expect(j2.instance.id).toBe(instanceId);
  });

  it('POST /workflow-completions advances a two-step sequential instance when publishToRedis is false', async () => {
    const graph = compiledWorkflowGraphSchema.parse({
      schemaVersion: 1,
      compilerVersion: 'wm-p1-integration',
      inputFormat: 'text',
      steps: [
        { stepId: 'step_a', order: 0, kind: 'sequential', title: 'a' },
        { stepId: 'step_b', order: 1, kind: 'sequential', title: 'b' },
      ],
    });

    const s3 = randomUUID().replace(/-/g, '').slice(0, 12);
    const t3 = `wmP1Int_${s3}`;
    const k3 = `p1.int.advance.${s3}`;
    const v3 = `v-${s3}`;

    const reg = await registerAskableWmDefinition({
      tenantId: t3,
      definitionKey: k3,
      definitionVersion: v3,
      compile: false,
      compiledGraphJson: graph,
      registrationSource: 'wm-phase1-integration-test',
    });
    expect(reg.ok).toBe(true);
    if (!reg.ok) throw new Error('register failed');
    const definitionId = reg.definition.id;

    const startRes = await postInstances(
      postJson('http://localhost/api/v1/instances', {
        tenantId: t3,
        definitionKey: k3,
        definitionVersion: v3,
        userId: 'wm-p1-integration',
        registrationSource: 'wm-phase1-integration-test',
      }),
    );
    expect(startRes.status).toBe(200);
    const { instance } = (await startRes.json()) as { instance: { id: string } };
    const instanceId = instance.id;
    created.push({ instanceId, definitionId });

    const dedupe = `wm-p1-int-complete-${s3}`;
    const completeRes = await postWorkflowCompletions(
      postJson('http://localhost/api/v1/workflow-completions', {
        tenantId: t3,
        instanceId,
        type: 'STEP_COMPLETED',
        stepId: 'step_a',
        actorType: 'executor',
        executionStatus: 'succeeded',
        completionDedupeKey: dedupe,
        publishToRedis: false,
        payloadJson: { source: 'wm-phase1-lifecycle.integration.test' },
      }),
    );
    expect(completeRes.status).toBe(200);
    const completeJson = (await completeRes.json()) as { advance?: { action: string; nextStepId?: string } };
    expect(completeJson.advance?.action).toBe('enqueued_next');
    expect(completeJson.advance?.nextStepId).toBe('step_b');

    const getRes = await getInstanceById(
      new NextRequest(
        `http://localhost/api/v1/instances/${encodeURIComponent(instanceId)}?tenantId=${encodeURIComponent(t3)}`,
        { headers: { ...authHeaders() } },
      ),
      { params: Promise.resolve({ instanceId }) },
    );
    expect(getRes.status).toBe(200);
    const detail = (await getRes.json()) as { instance: { currentStepId: string | null } };
    expect(detail.instance.currentStepId).toBe('step_b');
  });
});
