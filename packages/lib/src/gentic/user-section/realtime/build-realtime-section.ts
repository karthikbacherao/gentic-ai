/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module user-section/realtime/build-realtime-section
 *
 * Builds the `[REAL_TIME_DETAILS]` block for the User Section prompt.
 */

import { finalizeSectionResult } from '../sizing-report';
import type { IndustryRealtimeConfig, RealTimeSectionInput, SectionBuildResult } from '../types';
import { buildIndustryRealTimeBlock, formatGeneralRealTimeDetails } from './build-industry-realtime';

const SECTION_ID = 'realtime_details';
const MARKER = '[REAL_TIME_DETAILS]';

/**
 * Assemble general and industry real-time details for agent consumption.
 *
 * @param input - Current time and optional industry enrichment data.
 * @param budgetTokens - Token budget hint (shared tenant+realtime pool).
 * @param industryConfig - Industry realtime stub/config (default disabled).
 */
export function buildRealTimeSection(
  input: RealTimeSectionInput,
  budgetTokens: number,
  industryConfig: IndustryRealtimeConfig = { enabled: false },
): SectionBuildResult {
  const general = formatGeneralRealTimeDetails(input.now, input.timezone);
  const industry = buildIndustryRealTimeBlock(input, industryConfig);

  const text = [
    MARKER,
    '',
    'The following is the actual current date and time. You MUST use it to answer with a proper sense of time.',
    '- When discussing events, deadlines, or any date: compare them to the current date below.',
    '- Use this for greetings (time of day), "today", scheduling, and any time-sensitive answers.',
    '',
    general,
    '',
    '[INDUSTRY_REAL_TIME]',
    industry,
  ].join('\n');

  return finalizeSectionResult({
    sectionId: SECTION_ID,
    marker: MARKER,
    text,
    budgetTokens,
  });
}
