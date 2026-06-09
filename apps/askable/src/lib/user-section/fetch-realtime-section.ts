/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module askable/user-section/fetch-realtime-section
 *
 * Produces RealTimeSectionInput for session-init user section assembly.
 */

import type { RealTimeSectionInput } from '@repo/lib/gentic/user-section';

/** Parameters for building real-time section input. */
export interface FetchRealTimeSectionParams {
  now?: Date;
  timezone?: string;
  industry?: string;
}

/**
 * Build real-time section input with current timestamp and optional industry hint.
 *
 * @param params - Optional timestamp, timezone, and industry from agent context.
 */
export function fetchRealTimeSectionInput(
  params: FetchRealTimeSectionParams = {},
): RealTimeSectionInput {
  return {
    now: params.now ?? new Date(),
    timezone: params.timezone,
    industry: params.industry,
    industryRealtime: undefined,
  };
}
