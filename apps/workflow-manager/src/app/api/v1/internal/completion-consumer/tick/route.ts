import { NextResponse, type NextRequest } from 'next/server';
import {
  WM_COMPLETION_CONSUMER_GROUP,
  ackWmCompletionMessages,
  createWmRedisClient,
  readWmCompletionGroupMessages,
} from '@repo/lib/gentic/wm';
import { assertCanMutate } from '@/lib/api-auth';
import { getCorrelationId } from '@/lib/wm-http';
import { getWorkflowManagerRedisUrl, getWorkflowManagerConsumerName } from '@/lib/env';
import { applyRedisStreamCompletionEnvelope } from '@/lib/wm-apply-completion';

/**
 * One blocking read + durable apply + XACK (cron / sidecar can POST periodically).
 * **W2:** Reads **`askable:wm:completion:v1`** consumer group; completion envelopes and **`ORCHESTRATOR_WAKE`** share this stream.
 * Requires `WORKFLOW_MANAGER_REDIS_URL` and Bearer when `WORKFLOW_MANAGER_API_TOKEN` is set.
 */
export async function POST(request: NextRequest) {
  const auth = assertCanMutate(request);
  if (auth) return auth;

  const correlationId = getCorrelationId(request);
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
    pendingNoAck: 0,
    skipReasons: {} as Record<string, number>,
    instanceMissing: 0,
    errors: [] as string[],
  };

  try {
    const { streamKey, entries } = await readWmCompletionGroupMessages(redis, {
      consumerName: getWorkflowManagerConsumerName(),
      count,
      blockMs,
    });
    summary.read = entries.length;

    const toAck: string[] = [];

    for (const { id, envelope } of entries) {
      try {
        const result = await applyRedisStreamCompletionEnvelope(id, envelope);
        if (result.kind === 'skip') {
          summary.skipped += 1;
          summary.skipReasons[result.reason] = (summary.skipReasons[result.reason] ?? 0) + 1;
          toAck.push(id);
        } else if (result.kind === 'duplicate') {
          summary.duplicate += 1;
          toAck.push(id);
        } else if (result.kind === 'applied') {
          summary.applied += 1;
          toAck.push(id);
        } else {
          summary.instanceMissing += 1;
          summary.pendingNoAck += 1;
        }
      } catch (e) {
        const msg = e instanceof Error ? e.message : 'apply_failed';
        summary.errors.push(`${id}: ${msg}`);
        summary.pendingNoAck += 1;
      }
    }

    if (toAck.length > 0) {
      await ackWmCompletionMessages(redis, streamKey, WM_COMPLETION_CONSUMER_GROUP, toAck);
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
