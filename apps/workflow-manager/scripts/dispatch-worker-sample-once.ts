/**
 * Sample **external** dispatch consumer: **`XREADGROUP`** on **`askable-wm-dispatch-workers`**, then
 * **`POST /api/v1/workflow-completions`** (same contract as real K8s workers).
 *
 * Env:
 * - **`WORKFLOW_MANAGER_REDIS_URL`** (required)
 * - **`WORKFLOW_MANAGER_SAMPLE_WORKER_BASE_URL`** — WM base URL (default **`http://127.0.0.1:3020`**)
 * - **`WORKFLOW_MANAGER_API_TOKEN`** — Bearer if WM enforces auth on completions
 * - **`WORKFLOW_MANAGER_DISPATCH_WORKER_CONSUMER_NAME`** — optional stable consumer name
 *
 * Run: **`npm run wm:dispatch-worker-sample --workspace workflow-manager`**
 */
import {
  WM_DISPATCH_WORKER_CONSUMER_GROUP,
  ackWmDispatchMessages,
  createWmRedisClient,
  readWmDispatchWorkerGroupMessages,
  wmDispatchSequentialCompletionDedupeKey,
} from '@repo/lib/gentic/wm';

const redisUrl = process.env.WORKFLOW_MANAGER_REDIS_URL?.trim();
const baseUrl = (
  process.env.WORKFLOW_MANAGER_SAMPLE_WORKER_BASE_URL?.trim() || 'http://127.0.0.1:3020'
).replace(/\/$/, '');
const token = process.env.WORKFLOW_MANAGER_API_TOKEN?.trim();
const consumerName =
  process.env.WORKFLOW_MANAGER_DISPATCH_WORKER_CONSUMER_NAME?.trim() ||
  `wm-sample-worker-${process.pid}`;

async function postCompletion(body: Record<string, unknown>): Promise<Response> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  return fetch(`${baseUrl}/api/v1/workflow-completions`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
}

async function main(): Promise<void> {
  if (!redisUrl) {
    console.error('WORKFLOW_MANAGER_REDIS_URL is required');
    process.exit(1);
  }

  const redis = createWmRedisClient(redisUrl);
  const count = Math.min(Number(process.env.WORKFLOW_MANAGER_SAMPLE_WORKER_COUNT ?? '10') || 10, 100);
  const blockMs = Math.min(Number(process.env.WORKFLOW_MANAGER_SAMPLE_WORKER_BLOCK_MS ?? '3000') || 3000, 30000);

  try {
    const { streamKey, entries } = await readWmDispatchWorkerGroupMessages(redis, {
      consumerName,
      count,
      blockMs,
    });

    const summary = {
      read: entries.length,
      acked: 0,
      posted: 0,
      skipped: 0,
      invalid: 0,
      httpError: 0,
      instanceMissing: 0,
    };
    const toAck: string[] = [];

    for (const entry of entries) {
      if (entry.kind === 'invalid') {
        summary.invalid += 1;
        toAck.push(entry.id);
        continue;
      }
      const p = entry.payload;
      if (p.stepKind === 'human_approval' || p.stepKind === 'parallelMap') {
        summary.skipped += 1;
        toAck.push(entry.id);
        continue;
      }

      const completionDedupeKey = wmDispatchSequentialCompletionDedupeKey(entry.id);
      const res = await postCompletion({
        tenantId: p.tenantId,
        instanceId: p.instanceId,
        type: 'STEP_COMPLETED',
        stepId: p.stepId,
        actorType: 'executor',
        executionStatus: 'succeeded',
        completionDedupeKey,
        payloadJson: {
          source: 'wm-dispatch-worker-sample-script',
          taskId: p.taskId,
          correlationId: p.correlationId,
        },
      });

      if (res.status === 404) {
        summary.instanceMissing += 1;
        continue;
      }
      if (!res.ok) {
        summary.httpError += 1;
        const t = await res.text();
        console.error(`HTTP ${res.status} for ${entry.id}: ${t.slice(0, 500)}`);
        continue;
      }

      summary.posted += 1;
      toAck.push(entry.id);
    }

    if (toAck.length > 0) {
      await ackWmDispatchMessages(redis, streamKey, WM_DISPATCH_WORKER_CONSUMER_GROUP, toAck);
      summary.acked = toAck.length;
    }

    console.log(JSON.stringify({ ok: true, summary }, null, 2));
  } finally {
    await redis.quit();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
