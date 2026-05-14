import { NextResponse } from 'next/server';
import { createWmRedisClient, WM_COMPLETION_STREAM_KEY } from '@repo/lib/gentic/wm';
import { getWorkflowManagerCompletionStreamMaxXlenBefore429 } from '@/lib/env';
import { incrementWmHttpBackpressure429 } from '@/lib/wm-metrics';

/**
 * **W17** — When **`WORKFLOW_MANAGER_COMPLETION_STREAM_MAX_XLEN_BEFORE_429`** is set and Redis is configured,
 * rejects **`POST /api/v1/workflow-completions`** fan-out path if **`askable:wm:completion:v1`** length is already at/above the cap.
 */
export async function assertCompletionStreamBackpressureOk(
  redisUrl: string,
  correlationId: string,
): Promise<NextResponse | null> {
  const max = getWorkflowManagerCompletionStreamMaxXlenBefore429();
  if (max === undefined || max <= 0) return null;

  const redis = createWmRedisClient(redisUrl);
  try {
    const len = await redis.xlen(WM_COMPLETION_STREAM_KEY);
    const n = typeof len === 'number' && Number.isFinite(len) ? len : 0;
    if (n >= max) {
      incrementWmHttpBackpressure429();
      return NextResponse.json(
        {
          error: 'completion_stream_backpressure',
          correlationId,
          xlen: n,
          max,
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
