/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module user-section/context/short-term/transform-short-term-context
 *
 * Rules-based transformer for short-term context (most recent state + next actions).
 */

import type { SectionBuildResult, ShortTermContextInput } from '../../types';
import { buildShortTermContext } from './build-short-term-context';

/**
 * Apply rules-based structuring to short-term context.
 *
 * Phase 1 rebuilds via {@link buildShortTermContext} which already emits the target template.
 *
 * @param input - Short-term session/workflow input.
 * @param budgetTokens - AgentMem shared pool budget hint.
 */
export function transformShortTermContext(
  input: ShortTermContextInput,
  budgetTokens: number,
): SectionBuildResult {
  return buildShortTermContext(input, budgetTokens);
}
