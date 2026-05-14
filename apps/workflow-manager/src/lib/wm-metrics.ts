import type { WmRedisQueueDepthSnapshot } from '@/lib/wm-redis-queue-depths';

/**
 * Minimal in-process counters for **W16** (Prometheus scrape via **`GET /api/v1/internal/metrics`**).
 * Resets on process restart (Phase 1; durable metrics later).
 */
let httpCompletionsAccepted = 0;
let httpInstancesStarted = 0;
let httpBackpressure429 = 0;
let httpInstancePause = 0;
let httpInstanceInterrupt = 0;
let httpInstanceResume = 0;
let hitlNotifyWebhookAttempt = 0;
let hitlNotifyWebhookFailure = 0;

/** Test-only reset (Vitest). */
export function resetWmHttpMetricsForTests(): void {
  httpCompletionsAccepted = 0;
  httpInstancesStarted = 0;
  httpBackpressure429 = 0;
  httpInstancePause = 0;
  httpInstanceInterrupt = 0;
  httpInstanceResume = 0;
  hitlNotifyWebhookAttempt = 0;
  hitlNotifyWebhookFailure = 0;
}

export function incrementWmHttpCompletionsAccepted(): void {
  httpCompletionsAccepted += 1;
}

export function incrementWmHttpInstancesStarted(): void {
  httpInstancesStarted += 1;
}

export function incrementWmHttpBackpressure429(): void {
  httpBackpressure429 += 1;
}

export function incrementWmHttpInstancePause(): void {
  httpInstancePause += 1;
}

export function incrementWmHttpInstanceInterrupt(): void {
  httpInstanceInterrupt += 1;
}

export function incrementWmHttpInstanceResume(): void {
  httpInstanceResume += 1;
}

export function incrementWmHitlNotifyWebhookAttempt(): void {
  hitlNotifyWebhookAttempt += 1;
}

export function incrementWmHitlNotifyWebhookFailure(): void {
  hitlNotifyWebhookFailure += 1;
}

export function getWmHttpMetricsSnapshot(): {
  httpCompletionsAccepted: number;
  httpInstancesStarted: number;
  httpBackpressure429: number;
  httpInstancePause: number;
  httpInstanceInterrupt: number;
  httpInstanceResume: number;
  hitlNotifyWebhookAttempt: number;
  hitlNotifyWebhookFailure: number;
} {
  return {
    httpCompletionsAccepted,
    httpInstancesStarted,
    httpBackpressure429,
    httpInstancePause,
    httpInstanceInterrupt,
    httpInstanceResume,
    hitlNotifyWebhookAttempt,
    hitlNotifyWebhookFailure,
  };
}

/** Prometheus exposition (text format 0.0.4). */
export function formatPrometheusMetrics(redis?: WmRedisQueueDepthSnapshot): string {
  const uptime = process.uptime();
  const rss = process.memoryUsage().rss;
  const {
    httpCompletionsAccepted: c,
    httpInstancesStarted: i,
    httpBackpressure429: b429,
    httpInstancePause: p,
    httpInstanceInterrupt: intr,
    httpInstanceResume: rsum,
    hitlNotifyWebhookAttempt: hnA,
    hitlNotifyWebhookFailure: hnF,
  } = getWmHttpMetricsSnapshot();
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
    '# HELP wm_http_completion_backpressure_429_total Completion HTTP requests rejected with 429 (Redis completion stream XLEN cap, W17).',
    '# TYPE wm_http_completion_backpressure_429_total counter',
    `wm_http_completion_backpressure_429_total ${b429}`,
    '# HELP wm_http_instance_pause_total Successful POST instance pause (W11).',
    '# TYPE wm_http_instance_pause_total counter',
    `wm_http_instance_pause_total ${p}`,
    '# HELP wm_http_instance_interrupt_total Successful POST instance interrupt (W11).',
    '# TYPE wm_http_instance_interrupt_total counter',
    `wm_http_instance_interrupt_total ${intr}`,
    '# HELP wm_http_instance_resume_total Successful POST instance resume (W11).',
    '# TYPE wm_http_instance_resume_total counter',
    `wm_http_instance_resume_total ${rsum}`,
    '# HELP wm_hitl_notify_webhook_attempt_total HITL notify webhook POST attempts (W10).',
    '# TYPE wm_hitl_notify_webhook_attempt_total counter',
    `wm_hitl_notify_webhook_attempt_total ${hnA}`,
    '# HELP wm_hitl_notify_webhook_failure_total HITL notify webhook failures (non-2xx or network, W10).',
    '# TYPE wm_hitl_notify_webhook_failure_total counter',
    `wm_hitl_notify_webhook_failure_total ${hnF}`,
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
