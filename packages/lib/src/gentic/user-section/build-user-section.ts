/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module user-section/build-user-section
 *
 * Orchestrates User Section assembly: tenant, realtime, and context blocks
 * with per-pool and total sizing reports (warn-only in Phase 1).
 */

import {
  createCombinedPoolWarning,
  estimateTokens,
  logSectionWarnings,
} from './sizing-report';
import { DEFAULT_USER_SECTION_SIZING } from './sizing-config';
import { buildContextSection } from './context/build-context-section';
import { buildRealTimeSection } from './realtime/build-realtime-section';
import { transformRealTimeSection } from './realtime/transform-realtime-section';
import { buildTenantSection } from './tenant/build-tenant-section';
import { transformTenantSection } from './tenant/transform-tenant-section';
import type {
  UserSectionBuildResult,
  UserSectionInput,
  UserSectionSizingConfig,
} from './types';

/** Options for {@link buildUserSection} and {@link transformUserSection}. */
export interface BuildUserSectionOptions {
  sizing?: UserSectionSizingConfig;
  warnLogger?: (event: string, payload: Record<string, unknown>) => void;
  logContext?: Record<string, unknown>;
}

/**
 * Build the full `[USER_SECTION]` prompt block from tenant, realtime, and context inputs.
 *
 * Applies sub-block transforms, checks combined pools (tenant+realtime, mem), and logs
 * overflow warnings without trimming content.
 *
 * @param input - Pre-fetched section inputs.
 * @param options - Optional sizing overrides and warning logger.
 */
export function buildUserSection(
  input: UserSectionInput,
  options: BuildUserSectionOptions = {},
): UserSectionBuildResult {
  const started = Date.now();
  const sizing = options.sizing ?? DEFAULT_USER_SECTION_SIZING;

  const tenantBuilt = transformTenantSection(
    buildTenantSection(input.tenant, sizing.tenantRealTimeMaxTokens),
  );
  const realtimeBuilt = transformRealTimeSection(
    buildRealTimeSection(
      input.realtime,
      sizing.tenantRealTimeMaxTokens,
      input.industryRealtimeConfig,
    ),
  );
  const context = buildContextSection(input.context, sizing);

  const tenantRealTimeTokens = tenantBuilt.estimatedTokens + realtimeBuilt.estimatedTokens;
  const warnings = [
    ...tenantBuilt.warnings,
    ...realtimeBuilt.warnings,
    ...context.warnings,
  ];

  if (tenantRealTimeTokens > sizing.tenantRealTimeMaxTokens) {
    warnings.push(
      createCombinedPoolWarning(
        'tenant_realtime',
        tenantRealTimeTokens,
        sizing.tenantRealTimeMaxTokens,
      ),
    );
  }

  const text = [
    '[USER_SECTION]',
    '',
    tenantBuilt.text,
    '',
    realtimeBuilt.text,
    '',
    context.text,
  ].join('\n');

  const estimatedTokens = estimateTokens(text);
  const userOverflow = Math.max(0, estimatedTokens - sizing.userSectionMaxTokens);

  if (userOverflow > 0) {
    warnings.push({
      code: 'SECTION_OVERFLOW',
      sectionId: 'user_section',
      message: `User section exceeds budget by ${userOverflow} tokens`,
      estimatedTokens,
      budgetTokens: sizing.userSectionMaxTokens,
    });
  }

  logSectionWarnings(warnings, options.warnLogger, options.logContext);

  const blocks = [tenantBuilt, realtimeBuilt, ...context.blocks];
  const metadata = {
    blocks: blocks.map((b) => ({
      sectionId: b.sectionId,
      wordCount: b.wordCount,
      estimatedTokens: b.estimatedTokens,
      budgetTokens: b.budgetTokens,
      overflowTokens: b.overflowTokens,
    })),
    totalEstimatedTokens: estimatedTokens,
    warningCount: warnings.length,
    durationMs: Date.now() - started,
  };

  return {
    text,
    blocks,
    estimatedTokens,
    budgetTokens: sizing.userSectionMaxTokens,
    warnings,
    metadata,
  };
}

/**
 * Transform and assemble the User Section (Phase 1 delegates to {@link buildUserSection}).
 */
export function transformUserSection(
  input: UserSectionInput,
  options: BuildUserSectionOptions = {},
): UserSectionBuildResult {
  return buildUserSection(input, options);
}
