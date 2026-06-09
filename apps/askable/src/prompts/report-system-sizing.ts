/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module prompts/report-system-sizing
 *
 * Measures existing hierarchical system prompt sub-sections and emits sizing warnings.
 * Does not modify assembled prompt text.
 */

import { buildSystemPrinciples } from './system/system-principles';
import { buildVoiceAgentGuidelines } from './system/voice-agent-guidelines';
import { buildToolCallBehaviors } from './system/tool-call-behaviors';
import { buildAgentValues } from './system/agent-values';
import { buildCompliance } from './system/compliance';
import { buildGuardrails } from './system/guardrails';
import type { AgentPromptContext } from './system/types';
import {
  DEFAULT_SYSTEM_SIZING,
  estimateTokens,
  finalizeSectionResult,
  logSectionWarnings,
  type SystemPromptSizingConfig,
  type SystemSizingReport,
} from '@repo/lib/gentic/user-section';

/** Options for {@link reportSystemPromptSizing}. */
export interface ReportSystemSizingOptions {
  sizing?: SystemPromptSizingConfig;
  warnLogger?: (event: string, payload: Record<string, unknown>) => void;
  logContext?: Record<string, unknown>;
}

/**
 * Measure system prompt sub-sections and emit warnings when over budget.
 *
 * Builds system body (principles, voice, tools, values, compliance) and guardrails
 * separately for token reporting. Does not modify or return the live session prompt.
 *
 * @param context - Agent prompt context used by the hierarchical prompt builder.
 * @param options - Optional sizing overrides and warning logger.
 */
export function reportSystemPromptSizing(
  context: AgentPromptContext,
  options: ReportSystemSizingOptions = {},
): SystemSizingReport {
  const sizing = options.sizing ?? DEFAULT_SYSTEM_SIZING;

  const systemParts: string[] = [
    buildSystemPrinciples(context).content,
    buildVoiceAgentGuidelines(context).content,
    buildToolCallBehaviors(context).content,
    buildAgentValues(context).content,
  ];

  if (context.complianceEnabled) {
    systemParts.push(buildCompliance(context).content);
  }

  const systemBodyText = systemParts.join('\n\n\n');
  const guardrailsText = buildGuardrails().content;

  const systemBody = finalizeSectionResult({
    sectionId: 'system_body',
    marker: '[SYSTEM_SECTION]',
    text: systemBodyText,
    budgetTokens: sizing.systemSectionMaxTokens,
  });

  const guardrails = finalizeSectionResult({
    sectionId: 'guardrails',
    marker: '[GUARDRAILS]',
    text: guardrailsText,
    budgetTokens: sizing.guardrailsMaxTokens,
  });

  const warnings = [...systemBody.warnings, ...guardrails.warnings];

  logSectionWarnings(
    warnings,
    options.warnLogger
      ? (warning, ctx) =>
          options.warnLogger!('system_prompt.sizing.overflow', {
            ...ctx,
            code: warning.code,
            sectionId: warning.sectionId,
            message: warning.message,
            estimatedTokens: warning.estimatedTokens,
            budgetTokens: warning.budgetTokens,
            overflowTokens: Math.max(
              0,
              warning.estimatedTokens - warning.budgetTokens,
            ),
          })
      : undefined,
    options.logContext,
  );

  return {
    systemBody,
    guardrails,
    combinedEstimatedTokens:
      systemBody.estimatedTokens + guardrails.estimatedTokens,
    warnings,
  };
}

/** @internal Re-export for unit tests. */
export { estimateTokens };
