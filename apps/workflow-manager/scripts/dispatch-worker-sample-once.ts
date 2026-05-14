/**
 * Sample **external** dispatch consumer: **`XREADGROUP`** on **`askable-wm-dispatch-workers`**, then
 * **`POST /api/v1/workflow-completions`** (same contract as real K8s workers).
 *
 * Env:
 * - **`WORKFLOW_MANAGER_REDIS_URL`** (required)
 * - **`WORKFLOW_MANAGER_SAMPLE_WORKER_BASE_URL`** — WM base URL (default **`http://127.0.0.1:3020`**)
 * - **`WORKFLOW_MANAGER_API_TOKEN`** — Bearer if WM enforces auth on completions
 * - **`WORKFLOW_MANAGER_DISPATCH_WORKER_CONSUMER_NAME`** — optional stable consumer name
 * - **`WORKFLOW_MANAGER_DISPATCH_EXECUTOR_SYNTHETIC_PARALLELMAP=1`** — dev-only: synthetic **`STEP_SHARD_COMPLETED`** for **`parallelMap`** entries (**W6**)
 *
 * Run: **`npm run wm:dispatch-worker-sample --workspace workflow-manager`**
 */
import { createWmRedisClient } from '@repo/lib/gentic/wm';
import { isWorkflowManagerDispatchExecutorSyntheticParallelMapEnabled } from '../src/lib/env';
import { processDispatchWorkerBatch } from '../src/lib/wm-dispatch-worker-process-batch';

const redisUrl = process.env.WORKFLOW_MANAGER_REDIS_URL?.trim();
const baseUrl = (
  process.env.WORKFLOW_MANAGER_SAMPLE_WORKER_BASE_URL?.trim() || 'http://127.0.0.1:3020'
).replace(/\/+$/, '');
const token = process.env.WORKFLOW_MANAGER_API_TOKEN?.trim();
const consumerName =
  process.env.WORKFLOW_MANAGER_DISPATCH_WORKER_CONSUMER_NAME?.trim() ||
  `wm-sample-worker-${process.pid}`;

async function main(): Promise<void> {
  if (!redisUrl) {
    console.error('WORKFLOW_MANAGER_REDIS_URL is required');
    process.exit(1);
  }

  const redis = createWmRedisClient(redisUrl);
  const count = Math.min(Number(process.env.WORKFLOW_MANAGER_SAMPLE_WORKER_COUNT ?? '10') || 10, 100);
  const blockMs = Math.min(Number(process.env.WORKFLOW_MANAGER_SAMPLE_WORKER_BLOCK_MS ?? '3000') || 3000, 30000);

  try {
    const { summary } = await processDispatchWorkerBatch(redis, {
      consumerName,
      count,
      blockMs,
      baseUrl,
      bearerToken: token,
      completionSource: 'wm-dispatch-worker-sample-script',
      syntheticParallelMapShards: isWorkflowManagerDispatchExecutorSyntheticParallelMapEnabled(),
    });
    console.log(JSON.stringify({ ok: true, summary }, null, 2));
  } finally {
    await redis.quit();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
