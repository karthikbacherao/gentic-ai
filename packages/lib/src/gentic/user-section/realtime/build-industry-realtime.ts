/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module user-section/realtime/build-industry-realtime
 *
 * General and industry-specific real-time detail formatters for the User Section.
 */

import type { IndustryRealtimeConfig, RealTimeSectionInput } from '../types';

/**
 * Format current date, time, timezone, and calendar details for the prompt.
 *
 * @param now - Current timestamp.
 * @param timezone - Optional configured timezone label.
 */
export function formatGeneralRealTimeDetails(now: Date, timezone?: string): string {
  const iso = now.toISOString();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const dateStr = `${y}-${m}-${d}`;
  const timeStr = now.toTimeString().slice(0, 8);
  const tzOffset = -now.getTimezoneOffset();
  const tzSign = tzOffset >= 0 ? '+' : '-';
  const tzHours = Math.floor(Math.abs(tzOffset) / 60);
  const tzMins = Math.abs(tzOffset) % 60;
  const tzStr = `UTC${tzSign}${String(tzHours).padStart(2, '0')}:${String(tzMins).padStart(2, '0')}`;
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const dayOfWeek = dayNames[now.getDay()] ?? 'Unknown';
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  const monthName = monthNames[now.getMonth()] ?? '';
  const dayOfMonth = now.getDate();
  const year = now.getFullYear();

  const lines = [
    `Current date (local, YYYY-MM-DD): ${dateStr}`,
    `Current time (local, HH:MM:SS): ${timeStr}`,
    `Day of week: ${dayOfWeek}`,
    `Calendar date: ${monthName} ${dayOfMonth}, ${year}`,
    `Timezone offset: ${tzStr}`,
    `ISO 8601 (UTC): ${iso}`,
  ];

  if (timezone?.trim()) {
    lines.push(`Configured timezone: ${timezone.trim()}`);
  }

  return lines.join('\n');
}

/**
 * Build the industry-specific real-time enrichment block.
 *
 * Phase 1 returns a stub when enabled but no fetched data is present.
 *
 * @param input - Real-time section input including optional industry payload.
 * @param config - Industry realtime query configuration.
 */
export function buildIndustryRealTimeBlock(
  input: RealTimeSectionInput,
  config: IndustryRealtimeConfig,
): string {
  if (!config.enabled) {
    return '[INDUSTRY_REAL_TIME: not configured.]';
  }

  if (input.industryRealtime?.trim()) {
    return input.industryRealtime.trim();
  }

  const industry = input.industry?.trim() || 'unknown';
  return `[INDUSTRY_REAL_TIME: industry "${industry}" enrichment is enabled but no data was fetched yet.]`;
}
