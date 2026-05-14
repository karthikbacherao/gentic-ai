import { describe, expect, it } from 'vitest';
import {
  buildSchedulerIdempotencyKey,
  sanitizeScheduleKeyForIdempotency,
  schedulerTimeBucketUtc,
} from './wm-scheduler';

describe('wm-scheduler', () => {
  it('schedulerTimeBucketUtc hour', () => {
    const d = new Date('2026-05-13T14:35:00.000Z');
    expect(schedulerTimeBucketUtc(d, 'hour')).toBe('2026-05-13T14');
  });

  it('schedulerTimeBucketUtc day', () => {
    const d = new Date('2026-05-13T14:35:00.000Z');
    expect(schedulerTimeBucketUtc(d, 'day')).toBe('2026-05-13');
  });

  it('sanitizeScheduleKeyForIdempotency', () => {
    expect(sanitizeScheduleKeyForIdempotency('nightly/mem')).toBe('nightly_mem');
  });

  it('buildSchedulerIdempotencyKey', () => {
    expect(buildSchedulerIdempotencyKey('job-a', '2026-05-13T14')).toBe('wm-scheduler:job-a:2026-05-13T14');
  });
});
