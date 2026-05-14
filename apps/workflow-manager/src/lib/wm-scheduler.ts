/**
 * **W19** — stable idempotency keys for cron / timer schedulers calling **`POST /api/v1/instances`**.
 * Buckets are UTC so multiple hosts agree on the same key within the window.
 */

export type SchedulerIdempotencyGranularity = 'hour' | 'day';

/** UTC time bucket string used in **`Idempotency-Key`** (hour: `YYYY-MM-DDTHH`, day: `YYYY-MM-DD`). */
export function schedulerTimeBucketUtc(now: Date, granularity: SchedulerIdempotencyGranularity): string {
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

/** Header value for **`Idempotency-Key`** — dedupes starts per tenant when WM receives the same key (W3). */
export function buildSchedulerIdempotencyKey(
  scheduleKey: string,
  bucket: string,
  prefix = 'wm-scheduler',
): string {
  return `${prefix}:${sanitizeScheduleKeyForIdempotency(scheduleKey)}:${bucket}`;
}
