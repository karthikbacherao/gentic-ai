/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module integrations/sync/is-cron-due
 */

import { CronExpressionParser } from 'cron-parser';

/**
 * Returns whether a profile cron is due at `tickTime` given last success.
 *
 * @param cronExpression - Standard 5-field cron on profile header.
 * @param timeZone - IANA timezone (defaults UTC when invalid).
 * @param lastSuccessAt - Prior successful pull completion.
 * @param tickTime - Scheduler tick instant.
 */
export function isCronDue(
  cronExpression: string,
  timeZone: string,
  lastSuccessAt: Date | null,
  tickTime: Date = new Date(),
): boolean {

  const tz = timeZone?.trim() || `UTC`;
  if (!lastSuccessAt) {
    return true;
  }

  try {
    const interval = CronExpressionParser.parse(cronExpression, {
      tz,
      currentDate: lastSuccessAt,
    });
    const next = interval.next().toDate();
    return next.getTime() <= tickTime.getTime();
  } catch {
    return false;
  }

}
