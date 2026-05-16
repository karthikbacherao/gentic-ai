import {
  getWorkflowManagerApiToken,
  getWorkflowManagerJwtHs256Secret,
  getWorkflowManagerMetricsScrapeToken,
  getWorkflowManagerRedisUrl,
  isWorkflowManagerApiAuthConfigured,
  isWorkflowManagerDispatchWorkerTickEnabled,
  isWorkflowManagerSequentialDispatchStubEnabled,
} from '@/lib/env';
import { getWmHttpMetricsSnapshot } from '@/lib/wm-metrics';
import { isNextProductionBuild } from '@/lib/next-build';
import { collectWmRedisQueueDepthSnapshot, type WmRedisQueueDepthSnapshot } from '@/lib/wm-redis-queue-depths';

/** Phase 1 operator summary — lightweight process + deployment flags (**W16**); instance/queue counts remain stub until Supabase/Redis wiring. Includes **`httpMetrics`** (HTTP completion / instance-start counters). */
export function getObservabilitySummaryStub() {
  const redisUrl = getWorkflowManagerRedisUrl();
  return {
    phase: 1,
    workflowInstances: {
      total: 0,
      running: 0,
      failed: 0,
      awaitingHuman: 0,
      note: 'Stub — connect to WM persistence (Supabase) when engine lands.',
    },
    queues: {
      completionDepth: null,
      retryDepth: null,
      note: 'Stub — connect to Redis control channels (WM spec 1.6 D7).',
    },
    deployment: {
      redisCompletionAndDispatchConfigured: Boolean(redisUrl),
      sequentialDispatchStubEnabled: isWorkflowManagerSequentialDispatchStubEnabled(),
      dispatchWorkerTickEnabled: isWorkflowManagerDispatchWorkerTickEnabled(),
      mutatingAuthConfigured: isWorkflowManagerApiAuthConfigured(),
      staticBearerConfigured: Boolean(getWorkflowManagerApiToken()),
      jwtHs256Configured: Boolean(getWorkflowManagerJwtHs256Secret()),
      metricsScrapeTokenConfigured: Boolean(getWorkflowManagerMetricsScrapeToken()),
      /** **W16** / **S5** — use **`redactSensitivePlainJson`** from **`wm-log-redaction`** before logging structured bodies that may contain **`resumeToken`**. */
      sensitiveKeyRedactionHelper: 'wm-log-redaction',
    },
    process: {
      uptimeSeconds: Math.floor(process.uptime()),
      pid: process.pid,
      node: process.version,
    },
    httpMetrics: getWmHttpMetricsSnapshot(),
    generatedAt: new Date().toISOString(),
  };
}

/** Async variant: fills **`queues`** from Redis stream lengths when **`WORKFLOW_MANAGER_REDIS_URL`** is set (**W16**). */
export async function getObservabilitySummaryWithRedis(): Promise<
  ReturnType<typeof getObservabilitySummaryStub> & {
    redisStreams: WmRedisQueueDepthSnapshot | null;
  }
> {
  const base = getObservabilitySummaryStub();
  const url = getWorkflowManagerRedisUrl();
  if (!url || isNextProductionBuild()) {
    return {
      ...base,
      redisStreams: null,
      queues: {
        ...base.queues,
        note: isNextProductionBuild()
          ? 'Redis probe skipped during next build.'
          : base.queues.note,
      },
    };
  }
  const snap = await collectWmRedisQueueDepthSnapshot(url);
  return {
    ...base,
    redisStreams: snap,
    queues: {
      ...base.queues,
      completionDepth: snap.probeOk ? snap.completionStreamLength : base.queues.completionDepth,
      retryDepth: snap.probeOk ? snap.dispatchStreamLength : base.queues.retryDepth,
      note: snap.probeOk
        ? 'Redis: completion stream length → completionDepth; dispatch stream length → retryDepth; see redisStreams for XPENDING.'
        : base.queues.note,
    },
  };
}
