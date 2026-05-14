import { NextResponse, type NextRequest } from 'next/server';
import {
  WM_DISPATCH_WORKER_CONSUMER_GROUP,
  ackWmDispatchMessages,
  createWmRedisClient,
  readWmDispatchWorkerGroupMessages,
} from '@repo/lib/gentic/wm';
import { assertCanMutate } from '@/lib/api-auth';
import { getCorrelationId } from '@/lib/wm-http';
import {
  getWorkflowManagerDispatchWorkerConsumerName,
  getWorkflowManagerRedisUrl,
  isWorkflowManagerDispatchWorkerTickEnabled,
} from '@/lib/env';
import { applySequentialDispatchCompletion } from '@/lib/wm-complete-sequential-dispatch';

/**
 * One blocking read on **`askable:wm:dispatch:v1`** (**`askable-wm-dispatch-workers`**) + sequential apply + XACK.
 * Mirrors external workers that call **`POST /api/v1/workflow-completions`**, but uses the in-process durable path.
 * Requires **`WORKFLOW_MANAGER_DISPATCH_WORKER_TICK=1`**; Bearer when **`WORKFLOW_MANAGER_API_TOKEN`** is set.
 */
export async function POST(request: NextRequest) {
  const auth = assertCanMutate(request);
  if (auth) return auth;

  const correlationId = getCorrelationId(request);

  if (!isWorkflowManagerDispatchWorkerTickEnabled()) {
    return NextResponse.json(
      {
        error:
          'WORKFLOW_MANAGER_DISPATCH_WORKER_TICK is not enabled (set to 1 to run worker-group tick)',
        correlationId,
      },
      { status: 503, headers: { 'X-Correlation-Id': correlationId } },
    );
  }

  const url = getWorkflowManagerRedisUrl();
  if (!url) {
    return NextResponse.json(
      { error: 'WORKFLOW_MANAGER_REDIS_URL not configured', correlationId },
      { status: 503, headers: { 'X-Correlation-Id': correlationId } },
    );
  }

  const { searchParams } = new URL(request.url);
  const count = Math.min(Number(searchParams.get('count') ?? '20') || 20, 100);
  const blockMs = Math.min(Number(searchParams.get('blockMs') ?? '5000') || 5000, 30000);

  const redis = createWmRedisClient(url);
  const summary = {
    read: 0,
    acked: 0,
    applied: 0,
    duplicate: 0,
    skipped: 0,
    invalidPayload: 0,
    pendingNoAck: 0,
    skipReasons: {} as Record<string, number>,
    instanceMissing: 0,
    errors: [] as string[],
  };

  try {
    const { streamKey, entries } = await readWmDispatchWorkerGroupMessages(redis, {
      consumerName: getWorkflowManagerDispatchWorkerConsumerName(),
      count,
      blockMs,
    });
    summary.read = entries.length;

    const toAck: string[] = [];

    for (const entry of entries) {
      if (entry.kind === 'invalid') {
        summary.invalidPayload += 1;
        toAck.push(entry.id);
        continue;
      }

      try {
        const result = await applySequentialDispatchCompletion(entry.id, entry.payload, 'worker_internal');
        if (result.kind === 'skip') {
          summary.skipped += 1;
          summary.skipReasons[result.reason] = (summary.skipReasons[result.reason] ?? 0) + 1;
          toAck.push(entry.id);
        } else if (result.kind === 'duplicate') {
          summary.duplicate += 1;
          toAck.push(entry.id);
        } else if (result.kind === 'applied') {
          summary.applied += 1;
          toAck.push(entry.id);
        } else {
          summary.instanceMissing += 1;
          summary.pendingNoAck += 1;
        }
      } catch (e) {
        const msg = e instanceof Error ? e.message : 'apply_failed';
        summary.errors.push(`${entry.id}: ${msg}`);
        summary.pendingNoAck += 1;
      }
    }

    if (toAck.length > 0) {
      await ackWmDispatchMessages(redis, streamKey, WM_DISPATCH_WORKER_CONSUMER_GROUP, toAck);
      summary.acked = toAck.length;
    }

    return NextResponse.json(
      { ok: true, correlationId, summary },
      { headers: { 'X-Correlation-Id': correlationId } },
    );
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'tick_failed';
    return NextResponse.json(
      { error: msg, correlationId, summary },
      { status: 500, headers: { 'X-Correlation-Id': correlationId } },
    );
  } finally {
    await redis.quit();
  }
}
