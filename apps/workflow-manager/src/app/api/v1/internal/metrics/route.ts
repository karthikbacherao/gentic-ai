import { NextResponse, type NextRequest } from 'next/server';
import { assertInternalMetricsAuthorized } from '@/lib/api-auth';
import { getWorkflowManagerRedisUrl } from '@/lib/env';
import { getCorrelationId } from '@/lib/wm-http';
import { formatPrometheusMetrics } from '@/lib/wm-metrics';
import { collectWmRedisQueueDepthSnapshot } from '@/lib/wm-redis-queue-depths';

/**
 * **W16** — Prometheus-style text metrics (in-process counters + process gauges + optional Redis queue depth).
 * Auth: mutating Bearer/JWT (**`assertCanMutate`**) or **`X-WM-Metrics-Token`** when **`WORKFLOW_MANAGER_METRICS_SCRAPE_TOKEN`** is set.
 */
export async function GET(request: NextRequest) {
  const auth = assertInternalMetricsAuthorized(request);
  if (auth) return auth;
  const correlationId = getCorrelationId(request);
  const redisUrl = getWorkflowManagerRedisUrl();
  let redis: Awaited<ReturnType<typeof collectWmRedisQueueDepthSnapshot>> | undefined;
  if (redisUrl) {
    try {
      redis = await collectWmRedisQueueDepthSnapshot(redisUrl);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      redis = {
        probeOk: false,
        probeError: msg,
        completionStreamLength: 0,
        dispatchStreamLength: 0,
        completionGroupPending: null,
        dispatchWorkerGroupPending: null,
        dispatchStubGroupPending: null,
      };
    }
  }
  const body = formatPrometheusMetrics(redis);
  return new NextResponse(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; version=0.0.4; charset=utf-8',
      'X-Correlation-Id': correlationId,
      'Cache-Control': 'no-store',
    },
  });
}
