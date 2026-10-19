import { RSI_DAILY_HOUR } from '@/lib/constants';

/** Resolve default RSI timezone from env (fallback UTC). */
export function defaultRsiTimezone(): string {
  return process.env.STUDIO_RSI_TIMEZONE?.trim() || 'UTC';
}

/**
 * Next daily 08:00 instant in the given IANA timezone, as a UTC Date.
 * If `from` is already past today's 08:00 in that zone, returns tomorrow's 08:00.
 */
export function computeNextRsiRunAt(
  from: Date = new Date(),
  timeZone: string = defaultRsiTimezone(),
  hour: number = RSI_DAILY_HOUR,
): Date {
  const tz = timeZone.trim() || 'UTC';
  const parts = getZonedParts(from, tz);
  const targetToday = zonedLocalToUtc(parts.year, parts.month, parts.day, hour, 0, 0, tz);
  if (from.getTime() < targetToday.getTime()) {
    return targetToday;
  }
  const tomorrow = addCalendarDays(parts.year, parts.month, parts.day, 1);
  return zonedLocalToUtc(tomorrow.year, tomorrow.month, tomorrow.day, hour, 0, 0, tz);
}

function getZonedParts(
  date: Date,
  timeZone: string,
): { year: number; month: number; day: number; hour: number; minute: number } {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  const bag: Record<string, string> = {};
  for (const part of fmt.formatToParts(date)) {
    if (part.type !== 'literal') bag[part.type] = part.value;
  }
  return {
    year: Number(bag.year),
    month: Number(bag.month),
    day: Number(bag.day),
    hour: Number(bag.hour),
    minute: Number(bag.minute),
  };
}

function addCalendarDays(
  year: number,
  month: number,
  day: number,
  days: number,
): { year: number; month: number; day: number } {
  const utc = new Date(Date.UTC(year, month - 1, day + days));
  return {
    year: utc.getUTCFullYear(),
    month: utc.getUTCMonth() + 1,
    day: utc.getUTCDate(),
  };
}

/**
 * Convert a wall-clock local datetime in `timeZone` to a UTC Date by binary search.
 */
function zonedLocalToUtc(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
  timeZone: string,
): Date {
  // Approximate with UTC then refine — handles DST for common zones.
  let guess = Date.UTC(year, month - 1, day, hour, minute, second);
  for (let i = 0; i < 4; i += 1) {
    const parts = getZonedParts(new Date(guess), timeZone);
    const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, 0);
    const wanted = Date.UTC(year, month - 1, day, hour, minute, second);
    const delta = wanted - asUtc;
    if (delta === 0) break;
    guess += delta;
  }
  return new Date(guess);
}

export function selectFeaturesForRelease<T extends { priority: number; sortOrder: number }>(
  pending: T[],
  minCount: number,
  maxCount: number,
): T[] {
  const sorted = [...pending].sort(
    (a, b) => b.priority - a.priority || a.sortOrder - b.sortOrder,
  );
  const count = Math.min(maxCount, Math.max(minCount, Math.min(sorted.length, maxCount)));
  // Prefer mid-band: at least min when available, otherwise all pending.
  if (sorted.length <= minCount) return sorted;
  if (sorted.length <= maxCount) return sorted;
  return sorted.slice(0, count);
}
