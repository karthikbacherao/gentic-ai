import type Redis from 'ioredis';
import {
  WM_DISPATCH_WORKER_CONSUMER_GROUP,
  ackWmDispatchMessages,
  readWmDispatchWorkerGroupMessages,
  wmDispatchParallelMapSyntheticShardDedupeKey,
  wmDispatchSequentialCompletionDedupeKey,
} from '@repo/lib/gentic/wm';

export type DispatchWorkerProcessSummary = {
  read: number;
  acked: number;
  /** Successful **`STEP_COMPLETED`** (sequential) HTTP posts. */
  posted: number;
  /** Successful **`STEP_SHARD_COMPLETED`** HTTP posts (synthetic **`parallelMap`** path). */
  shardPosts: number;
  skipped: number;
  invalid: number;
  httpError: number;
  instanceMissing: number;
};

/**
 * One **`XREADGROUP`** batch on **`askable-wm-dispatch-workers`**: validate payload, **`POST`**
 * **`/api/v1/workflow-completions`** for **sequential** steps (or synthetic **`parallelMap`** shards when enabled),
 * **XACK** applied / skipped / invalid ids.
 *
 * Shared by **`wm:dispatch-worker-sample`** (one shot) and **`wm:dispatch-executor`** (loop) — **W6**.
 */
export async function processDispatchWorkerBatch(
  redis: Redis,
  opts: {
    consumerName: string;
    count: number;
    blockMs: number;
    baseUrl: string;
    bearerToken?: string;
    /** `payloadJson.source` on completions (default **`wm-dispatch-executor`**). */
    completionSource?: string;
    /**
     * When true, **`parallelMap`** dispatch entries receive **`STEP_SHARD_COMPLETED`** for each synthetic shard
     * (**dev / tests only** — see **`isWorkflowManagerDispatchExecutorSyntheticParallelMapEnabled`**).
     */
    syntheticParallelMapShards?: boolean;
  },
): Promise<{ streamKey: string; summary: DispatchWorkerProcessSummary }> {
  const { streamKey, entries } = await readWmDispatchWorkerGroupMessages(redis, {
    consumerName: opts.consumerName,
    count: opts.count,
    blockMs: opts.blockMs,
  });

  const summary: DispatchWorkerProcessSummary = {
    read: entries.length,
    acked: 0,
    posted: 0,
    shardPosts: 0,
    skipped: 0,
    invalid: 0,
    httpError: 0,
    instanceMissing: 0,
  };
  const toAck: string[] = [];

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (opts.bearerToken) headers.Authorization = `Bearer ${opts.bearerToken}`;
  const base = opts.baseUrl.replace(/\/+$/, '');
  const completionSource = opts.completionSource ?? 'wm-dispatch-executor';
  const synth = Boolean(opts.syntheticParallelMapShards);

  for (const entry of entries) {
    if (entry.kind === 'invalid') {
      summary.invalid += 1;
      toAck.push(entry.id);
      continue;
    }
    const p = entry.payload;

    if (p.stepKind === 'human_approval') {
      summary.skipped += 1;
      toAck.push(entry.id);
      continue;
    }

    if (p.stepKind === 'parallelMap') {
      if (!synth || !p.parallelMap) {
        summary.skipped += 1;
        toAck.push(entry.id);
        continue;
      }
      const required = Math.min(100, Math.max(1, Math.floor(p.parallelMap.maxShards)));
      let allOk = true;
      for (let i = 0; i < required; i++) {
        const shardId = `synthetic-${i}`;
        const completionDedupeKey = wmDispatchParallelMapSyntheticShardDedupeKey(entry.id, shardId);
        const res = await fetch(`${base}/api/v1/workflow-completions`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            tenantId: p.tenantId,
            instanceId: p.instanceId,
            type: 'STEP_SHARD_COMPLETED',
            stepId: p.stepId,
            shardId,
            actorType: 'executor',
            completionDedupeKey,
            advanceOrchestrator: false,
            payloadJson: {
              source: completionSource,
              taskId: p.taskId,
              correlationId: p.correlationId,
              syntheticShard: true,
            },
          }),
        });
        if (res.status === 404) {
          summary.instanceMissing += 1;
          allOk = false;
          break;
        }
        if (!res.ok) {
          summary.httpError += 1;
          const t = await res.text();
          console.error(`[dispatch-worker] parallelMap shard HTTP ${res.status} for ${entry.id} ${shardId}: ${t.slice(0, 500)}`);
          allOk = false;
          break;
        }
        summary.shardPosts += 1;
      }
      if (allOk) {
        toAck.push(entry.id);
      }
      continue;
    }

    const completionDedupeKey = wmDispatchSequentialCompletionDedupeKey(entry.id);
    const res = await fetch(`${base}/api/v1/workflow-completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        tenantId: p.tenantId,
        instanceId: p.instanceId,
        type: 'STEP_COMPLETED',
        stepId: p.stepId,
        actorType: 'executor',
        executionStatus: 'succeeded',
        completionDedupeKey,
        payloadJson: {
          source: completionSource,
          taskId: p.taskId,
          correlationId: p.correlationId,
        },
      }),
    });

    if (res.status === 404) {
      summary.instanceMissing += 1;
      continue;
    }
    if (!res.ok) {
      summary.httpError += 1;
      const t = await res.text();
      console.error(`[dispatch-worker] HTTP ${res.status} for ${entry.id}: ${t.slice(0, 500)}`);
      continue;
    }

    summary.posted += 1;
    toAck.push(entry.id);
  }

  if (toAck.length > 0) {
    await ackWmDispatchMessages(redis, streamKey, WM_DISPATCH_WORKER_CONSUMER_GROUP, toAck);
    summary.acked = toAck.length;
  }

  return { streamKey, summary };
}
