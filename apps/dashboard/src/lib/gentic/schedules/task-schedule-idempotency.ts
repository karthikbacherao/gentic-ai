/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module askable/schedules/task-schedule-idempotency
 *
 * Wave 3 (P1X-1b): WM idempotency keys aligned with workflow-manager W19 helpers.
 */

export type SchedulerIdempotencyGranularity = 'hour' | 'day';

export function schedulerTimeBucketUtc(
  now: Date,
  granularity: SchedulerIdempotencyGranularity,
): string {
  const d = new Date(now);
  if (Number.isNaN(d.getTime())) return 'invalid';
  const iso = d.toISOString();
  if (granularity === 'day') return iso.slice(0, 10);
  return iso.slice(0, 13);
}

const SCHEDULE_KEY_SANITIZE = /[^\w:.-]/g;

export function sanitizeScheduleKeyForIdempotency(scheduleKey: string): string {
  return scheduleKey.replace(SCHEDULE_KEY_SANITIZE, '_').slice(0, 120);
}

export function buildTaskScheduleIdempotencyKey(
  scheduleId: string,
  bucket: string,
  prefix = 'askb-schedule',
): string {
  return `${prefix}:${sanitizeScheduleKeyForIdempotency(scheduleId)}:${bucket}`;
}
