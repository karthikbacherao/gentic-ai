/**
 * Long-running **W6** executor: polls **`askable-wm-dispatch-workers`** and **`POST`s**
 * **`/api/v1/workflow-completions`** for **sequential** dispatches (same logic as **`wm:dispatch-worker-sample`**).
 *
 * Env:
 * - **`WORKFLOW_MANAGER_REDIS_URL`** (required)
 * - **`WORKFLOW_MANAGER_DISPATCH_EXECUTOR_BASE_URL`** — WM base URL (fallback: **`WORKFLOW_MANAGER_SAMPLE_WORKER_BASE_URL`**, default **`http://127.0.0.1:3020`**)
 * - **`WORKFLOW_MANAGER_API_TOKEN`** — Bearer for completions when WM auth is on
 * - **`WORKFLOW_MANAGER_DISPATCH_WORKER_CONSUMER_NAME`** — optional stable consumer name
 * - **`WORKFLOW_MANAGER_DISPATCH_EXECUTOR_COUNT`** — max messages per read (default **10**, max **100**)
 * - **`WORKFLOW_MANAGER_DISPATCH_EXECUTOR_BLOCK_MS`** — **`XREADGROUP` `BLOCK`** (default **3000**, max **30000**)
 * - **`WORKFLOW_MANAGER_DISPATCH_EXECUTOR_IDLE_MS`** — sleep when a read returned no entries (default **500**)
 * - **`WORKFLOW_MANAGER_DISPATCH_EXECUTOR_SYNTHETIC_PARALLELMAP=1`** — dev-only synthetic **`STEP_SHARD_COMPLETED`** for **`parallelMap`** dispatches (**W6**)
 *
 * Run: **`npm run wm:dispatch-executor --workspace workflow-manager`**
 *
 * Stop with **SIGINT** / **SIGTERM** (graceful **`redis.quit()`**).
 */
import { createWmRedisClient } from '@repo/lib/gentic/wm';
import { isWorkflowManagerDispatchExecutorSyntheticParallelMapEnabled } from '../src/lib/env';
import { processDispatchWorkerBatch } from '../src/lib/wm-dispatch-worker-process-batch';

const redisUrl = process.env.WORKFLOW_MANAGER_REDIS_URL?.trim();
const baseUrl = (
  process.env.WORKFLOW_MANAGER_DISPATCH_EXECUTOR_BASE_URL?.trim() ||
  process.env.WORKFLOW_MANAGER_SAMPLE_WORKER_BASE_URL?.trim() ||
  'http://127.0.0.1:3020'
).replace(/\/+$/, '');
const token = process.env.WORKFLOW_MANAGER_API_TOKEN?.trim();
const consumerName =
  process.env.WORKFLOW_MANAGER_DISPATCH_WORKER_CONSUMER_NAME?.trim() ||
  `wm-dispatch-executor-${process.pid}`;

const count = Math.min(Number(process.env.WORKFLOW_MANAGER_DISPATCH_EXECUTOR_COUNT ?? '10') || 10, 100);
const blockMs = Math.min(Number(process.env.WORKFLOW_MANAGER_DISPATCH_EXECUTOR_BLOCK_MS ?? '3000') || 3000, 30000);
const idleMs = Math.min(
  Math.max(Number(process.env.WORKFLOW_MANAGER_DISPATCH_EXECUTOR_IDLE_MS ?? '500') || 500, 0),
  60_000,
);

let shuttingDown = false;

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

async function main(): Promise<void> {
  if (!redisUrl) {
    console.error('WORKFLOW_MANAGER_REDIS_URL is required');
    process.exit(1);
  }

  const redis = createWmRedisClient(redisUrl);

  const onSignal = (): void => {
    shuttingDown = true;
    console.error('[wm-dispatch-executor] shutdown requested');
  };
  process.on('SIGINT', onSignal);
  process.on('SIGTERM', onSignal);

  console.error(
    `[wm-dispatch-executor] started consumer=${consumerName} baseUrl=${baseUrl} count=${count} blockMs=${blockMs} idleMs=${idleMs}`,
  );

  try {
    while (!shuttingDown) {
      const { summary } = await processDispatchWorkerBatch(redis, {
        consumerName,
        count,
        blockMs,
        baseUrl,
        bearerToken: token,
        syntheticParallelMapShards: isWorkflowManagerDispatchExecutorSyntheticParallelMapEnabled(),
      });
      if (summary.read > 0) {
        console.log(JSON.stringify({ t: new Date().toISOString(), ...summary }));
      }
      if (summary.read === 0 && idleMs > 0) {
        await sleep(idleMs);
      }
    }
  } finally {
    await redis.quit();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
