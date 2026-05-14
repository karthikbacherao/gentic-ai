import { beforeEach, describe, expect, it } from 'vitest';
import type { WmRedisQueueDepthSnapshot } from './wm-redis-queue-depths';
import {
  formatPrometheusMetrics,
  getWmHttpMetricsSnapshot,
  incrementWmHitlNotifyWebhookAttempt,
  incrementWmHttpBackpressure429,
  incrementWmHttpCompletionsAccepted,
  incrementWmHttpDispatchBackpressure429,
  incrementWmHttpInstanceInterrupt,
  incrementWmHttpInstancesStarted,
  observeWorkflowCompletionAcceptedDurationSeconds,
  observeWorkflowInstanceStartDurationSeconds,
  resetWmHttpMetricsForTests,
} from './wm-metrics';

describe('wm-metrics', () => {
  beforeEach(() => {
    resetWmHttpMetricsForTests();
  });
  it('formatPrometheusMetrics includes counters and process lines', () => {
    incrementWmHttpCompletionsAccepted();
    incrementWmHttpInstancesStarted();
    incrementWmHttpBackpressure429();
    incrementWmHttpDispatchBackpressure429();
    incrementWmHttpInstanceInterrupt();
    incrementWmHitlNotifyWebhookAttempt();
    observeWorkflowCompletionAcceptedDurationSeconds(0.02);
    observeWorkflowInstanceStartDurationSeconds(0.15);
    const text = formatPrometheusMetrics();
    expect(text).toContain('wm_http_completions_accepted_total 1');
    expect(text).toContain('wm_http_instances_started_total 1');
    expect(text).toContain('wm_http_completion_backpressure_429_total 1');
    expect(text).toContain('wm_http_dispatch_stream_backpressure_429_total 1');
    expect(text).toContain('wm_http_workflow_completions_accepted_duration_seconds_bucket');
    expect(text).toContain('wm_http_instance_start_duration_seconds_bucket');
    expect(text).toContain('wm_http_instance_interrupt_total 1');
    expect(text).toContain('wm_hitl_notify_webhook_attempt_total 1');
    expect(text).toContain('wm_http_instance_pause_total 0');
    expect(text).toContain('wm_http_instance_resume_total 0');
    expect(text).toContain('wm_hitl_notify_webhook_failure_total 0');
    expect(text).toContain('wm_process_uptime_seconds');
    expect(text).toContain('wm_process_resident_memory_bytes');
  });

  it('getWmHttpMetricsSnapshot reflects increments', () => {
    const before = getWmHttpMetricsSnapshot().httpCompletionsAccepted;
    incrementWmHttpCompletionsAccepted();
    expect(getWmHttpMetricsSnapshot().httpCompletionsAccepted).toBe(before + 1);
  });

  it('formatPrometheusMetrics includes Redis gauges when snapshot passed', () => {
    const snap: WmRedisQueueDepthSnapshot = {
      probeOk: true,
      completionStreamLength: 2,
      dispatchStreamLength: 5,
      completionGroupPending: 1,
      dispatchWorkerGroupPending: 3,
      dispatchStubGroupPending: 0,
    };
    const text = formatPrometheusMetrics(snap);
    expect(text).toContain('wm_redis_queue_probe_ok 1');
    expect(text).toContain('wm_redis_completion_stream_messages 2');
    expect(text).toContain('wm_redis_dispatch_stream_messages 5');
    expect(text).toContain('wm_redis_completion_group_pending 1');
  });
});
