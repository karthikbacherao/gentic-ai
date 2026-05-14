import type { WmRedisQueueDepthSnapshot } from '@/lib/wm-redis-queue-depths';

/**
 * Minimal in-process counters for **W16** (Prometheus scrape via **`GET /api/v1/internal/metrics`**).
 * Resets on process restart (Phase 1; durable metrics later).
 */
let httpCompletionsAccepted = 0;
let httpInstancesStarted = 0;

/** Test-only reset (Vitest). */
export function resetWmHttpMetricsForTests(): void {
  httpCompletionsAccepted = 0;
  httpInstancesStarted = 0;
}

export function incrementWmHttpCompletionsAccepted(): void {
  httpCompletionsAccepted += 1;
}

export function incrementWmHttpInstancesStarted(): void {
  httpInstancesStarted += 1;
}

export function getWmHttpMetricsSnapshot(): {
  httpCompletionsAccepted: number;
  httpInstancesStarted: number;
} {
  return {
    httpCompletionsAccepted,
    httpInstancesStarted,
  };
}

/** Prometheus exposition (text format 0.0.4). */
export function formatPrometheusMetrics(redis?: WmRedisQueueDepthSnapshot): string {
  const uptime = process.uptime();
  const rss = process.memoryUsage().rss;
  const { httpCompletionsAccepted: c, httpInstancesStarted: i } = getWmHttpMetricsSnapshot();
  const lines = [
    '# HELP wm_process_uptime_seconds Uptime of the Node.js process.',
    '# TYPE wm_process_uptime_seconds gauge',
    `wm_process_uptime_seconds ${uptime.toFixed(3)}`,
    '# HELP wm_process_resident_memory_bytes Resident set size (bytes).',
    '# TYPE wm_process_resident_memory_bytes gauge',
    `wm_process_resident_memory_bytes ${rss}`,
    '# HELP wm_http_completions_accepted_total Successful workflow completion HTTP ingests (non-duplicate append path).',
    '# TYPE wm_http_completions_accepted_total counter',
    `wm_http_completions_accepted_total ${c}`,
    '# HELP wm_http_instances_started_total Instance start HTTP requests that created a new row (not idempotent dedupe).',
    '# TYPE wm_http_instances_started_total counter',
    `wm_http_instances_started_total ${i}`,
  ];
  if (redis) {
    lines.push(
      '# HELP wm_redis_queue_probe_ok 1 if Redis queue depth snapshot succeeded.',
      '# TYPE wm_redis_queue_probe_ok gauge',
      `wm_redis_queue_probe_ok ${redis.probeOk ? 1 : 0}`,
    );
    if (redis.probeOk) {
      lines.push(
        '# HELP wm_redis_completion_stream_messages XLEN askable:wm:completion:v1',
        '# TYPE wm_redis_completion_stream_messages gauge',
        `wm_redis_completion_stream_messages ${redis.completionStreamLength}`,
        '# HELP wm_redis_dispatch_stream_messages XLEN askable:wm:dispatch:v1',
        '# TYPE wm_redis_dispatch_stream_messages gauge',
        `wm_redis_dispatch_stream_messages ${redis.dispatchStreamLength}`,
      );
      if (redis.completionGroupPending !== null) {
        lines.push(
          '# HELP wm_redis_completion_group_pending XPENDING askable-wm-completion',
          '# TYPE wm_redis_completion_group_pending gauge',
          `wm_redis_completion_group_pending ${redis.completionGroupPending}`,
        );
      }
      if (redis.dispatchWorkerGroupPending !== null) {
        lines.push(
          '# HELP wm_redis_dispatch_worker_group_pending XPENDING askable-wm-dispatch-workers',
          '# TYPE wm_redis_dispatch_worker_group_pending gauge',
          `wm_redis_dispatch_worker_group_pending ${redis.dispatchWorkerGroupPending}`,
        );
      }
      if (redis.dispatchStubGroupPending !== null) {
        lines.push(
          '# HELP wm_redis_dispatch_stub_group_pending XPENDING askable-wm-dispatch-stub',
          '# TYPE wm_redis_dispatch_stub_group_pending gauge',
          `wm_redis_dispatch_stub_group_pending ${redis.dispatchStubGroupPending}`,
        );
      }
    }
  }
  lines.push('');
  return lines.join('\n');
}
