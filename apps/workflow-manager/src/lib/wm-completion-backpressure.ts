import { NextResponse } from 'next/server';
import {
  createWmRedisClient,
  WM_COMPLETION_STREAM_KEY,
  WM_DISPATCH_STREAM_KEY,
} from '@repo/lib/gentic/wm';
import {
  getWorkflowManagerCompletionStreamMaxXlenBefore429,
  getWorkflowManagerDispatchStreamMaxXlenBefore429,
} from '@/lib/env';
import { incrementWmHttpBackpressure429, incrementWmHttpDispatchBackpressure429 } from '@/lib/wm-metrics';

async function assertStreamXlenBelowCap(params: {
  redisUrl: string;
  streamKey: string;
  max: number | undefined;
  correlationId: string;
  error: string;
  onReject: () => void;
}): Promise<NextResponse | null> {
  const { redisUrl, streamKey, max, correlationId, error, onReject } = params;
  if (max === undefined || max <= 0) return null;

  const redis = createWmRedisClient(redisUrl);
  try {
    const len = await redis.xlen(streamKey);
    const n = typeof len === 'number' && Number.isFinite(len) ? len : 0;
    if (n >= max) {
      onReject();
      return NextResponse.json(
        {
          error,
          correlationId,
          xlen: n,
          max,
          streamKey,
        },
        {
          status: 429,
          headers: {
            'X-Correlation-Id': correlationId,
            'Retry-After': '5',
          },
        },
      );
    }
  } finally {
    await redis.quit().catch(() => undefined);
  }
  return null;
}

/**
 * **W17** — When **`WORKFLOW_MANAGER_COMPLETION_STREAM_MAX_XLEN_BEFORE_429`** is set and Redis is configured,
 * rejects **`POST /api/v1/workflow-completions`** fan-out path if **`askable:wm:completion:v1`** length is already at/above the cap.
 */
export async function assertCompletionStreamBackpressureOk(
  redisUrl: string,
  correlationId: string,
): Promise<NextResponse | null> {
  return assertStreamXlenBelowCap({
    redisUrl,
    streamKey: WM_COMPLETION_STREAM_KEY,
    max: getWorkflowManagerCompletionStreamMaxXlenBefore429(),
    correlationId,
    error: 'completion_stream_backpressure',
    onReject: incrementWmHttpBackpressure429,
  });
}

/**
 * **W17** — When **`WORKFLOW_MANAGER_DISPATCH_STREAM_MAX_XLEN_BEFORE_429`** is set, rejects **`POST /api/v1/instances`**
 * before first-step dispatch enqueue if **`askable:wm:dispatch:v1`** **XLEN** is at/above the cap.
 */
export async function assertDispatchStreamBackpressureOk(
  redisUrl: string,
  correlationId: string,
): Promise<NextResponse | null> {
  return assertStreamXlenBelowCap({
    redisUrl,
    streamKey: WM_DISPATCH_STREAM_KEY,
    max: getWorkflowManagerDispatchStreamMaxXlenBefore429(),
    correlationId,
    error: 'dispatch_stream_backpressure',
    onReject: incrementWmHttpDispatchBackpressure429,
  });
}
