/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module askable/schedules/task-schedule-cron
 *
 * Wave 3 (P1X-1c): timezone-aware next-run computation for cron schedules.
 */

import { CronExpressionParser } from 'cron-parser';

/** Next cron fire strictly after `from` in the given IANA timezone. */
export function computeNextCronRunAt(
  cronExpression: string,
  timeZone: string,
  from: Date = new Date(),
): Date | null {
  const tz = timeZone?.trim() || 'UTC';
  try {
    const interval = CronExpressionParser.parse(cronExpression, {
      tz,
      currentDate: from,
    });
    return interval.next().toDate();
  } catch {
    return null;
  }
}
