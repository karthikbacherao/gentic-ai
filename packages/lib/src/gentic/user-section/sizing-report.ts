/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module user-section/sizing-report
 *
 * Token estimation, section result finalization, and overflow warning helpers.
 * Phase 1 uses warn-only overflow handling (no trimming).
 */

import type { SectionBuildResult, SectionWarning, SectionWarningCode } from './types';

/**
 * Estimate token count using the chars/4 heuristic.
 *
 * @param text - Serialized section text.
 * @returns Approximate token count (minimum 0).
 */
export function estimateTokens(text: string): number {
  if (!text) return 0;
  return Math.ceil(text.length / 4);
}

/**
 * Count whitespace-delimited words in section text.
 *
 * @param text - Serialized section text.
 * @returns Word count (0 for empty/whitespace-only text).
 */
export function countWords(text: string): number {
  if (!text.trim()) return 0;
  return text.split(/\s+/).filter(Boolean).length;
}

/**
 * Create a structured sizing warning object.
 */
export function createSectionWarning(
  code: SectionWarningCode,
  sectionId: string,
  message: string,
  estimatedTokens: number,
  budgetTokens: number,
): SectionWarning {
  return {
    code,
    sectionId,
    message,
    estimatedTokens,
    budgetTokens,
  };
}

/**
 * Build a {@link SectionBuildResult} with word/token counts and overflow warnings.
 *
 * @param params - Section identity, text, budget, and optional pre-existing warnings.
 */
export function finalizeSectionResult(params: {
  sectionId: string;
  marker: string;
  text: string;
  budgetTokens: number;
  extraWarnings?: SectionWarning[];
}): SectionBuildResult {
  const wordCount = countWords(params.text);
  const estimatedTokens = estimateTokens(params.text);
  const overflowTokens = Math.max(0, estimatedTokens - params.budgetTokens);
  const warnings: SectionWarning[] = [...(params.extraWarnings ?? [])];

  if (overflowTokens > 0) {
    warnings.push(
      createSectionWarning(
        'SECTION_OVERFLOW',
        params.sectionId,
        `Section "${params.sectionId}" exceeds budget by ${overflowTokens} tokens`,
        estimatedTokens,
        params.budgetTokens,
      ),
    );
  }

  return {
    sectionId: params.sectionId,
    marker: params.marker,
    text: params.text,
    wordCount,
    estimatedTokens,
    budgetTokens: params.budgetTokens,
    overflowTokens,
    warnings,
  };
}

/**
 * Create a warning when a combined token pool (e.g. tenant + realtime) exceeds budget.
 */
export function createCombinedPoolWarning(
  sectionId: string,
  estimatedTokens: number,
  budgetTokens: number,
): SectionWarning {
  return createSectionWarning(
    'COMBINED_POOL_OVERFLOW',
    sectionId,
    `Combined pool "${sectionId}" exceeds budget by ${Math.max(0, estimatedTokens - budgetTokens)} tokens`,
    estimatedTokens,
    budgetTokens,
  );
}

/**
 * Emit structured overflow warnings via an optional logger callback.
 *
 * @param warnings - Warnings to log.
 * @param logger - Optional `(event, payload)` sink (e.g. application logger).
 * @param context - Optional session/tenant context merged into each log payload.
 */
export function logSectionWarnings(
  warnings: SectionWarning[],
  logger?: (event: string, payload: Record<string, unknown>) => void,
  context?: Record<string, unknown>,
): void {
  if (!logger) return;
  for (const warning of warnings) {
    logger('user_section.sizing.overflow', {
      ...context,
      code: warning.code,
      sectionId: warning.sectionId,
      message: warning.message,
      estimatedTokens: warning.estimatedTokens,
      budgetTokens: warning.budgetTokens,
      overflowTokens: Math.max(0, warning.estimatedTokens - warning.budgetTokens),
    });
  }
}
