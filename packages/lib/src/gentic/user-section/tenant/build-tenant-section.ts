/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module user-section/tenant/build-tenant-section
 *
 * Builds the `[TENANT_SECTION]` block from agent/tenant configuration inputs.
 */

import { finalizeSectionResult } from '../sizing-report';
import type { SectionBuildResult, TenantSectionInput } from '../types';

const SECTION_ID = 'tenant_section';
const MARKER = '[TENANT_SECTION]';

/**
 * Assemble tenant configuration text (business context, persona, language, tools).
 *
 * @param input - Tenant and agent configuration fields.
 * @param budgetTokens - Token budget hint for sizing warnings (shared tenant+realtime pool).
 */
export function buildTenantSection(
  input: TenantSectionInput,
  budgetTokens: number,
): SectionBuildResult {
  const parts: string[] = [MARKER, ''];

  const { agentConfig } = input;
  const hasContent =
    agentConfig.businessContext?.trim() ||
    agentConfig.rolePersona?.trim() ||
    agentConfig.languageInstructions?.trim() ||
    agentConfig.toolBehaviors?.trim() ||
    agentConfig.eCommerceCapabilities?.trim();

  if (!hasContent) {
    parts.push('[TENANT_SECTION: agent configuration unavailable.]');
    return finalizeSectionResult({
      sectionId: SECTION_ID,
      marker: MARKER,
      text: parts.join('\n'),
      budgetTokens,
      extraWarnings: [
        {
          code: 'EMPTY_SECTION',
          sectionId: SECTION_ID,
          message: 'Tenant section has no configuration content',
          estimatedTokens: 0,
          budgetTokens,
        },
      ],
    });
  }

  if (agentConfig.businessContext?.trim()) {
    parts.push('[BUSINESS_CONTEXT]', agentConfig.businessContext.trim(), '');
  }

  if (agentConfig.rolePersona?.trim()) {
    parts.push('[ROLE_PERSONA]', agentConfig.rolePersona.trim(), '');
  }

  if (agentConfig.languageInstructions?.trim()) {
    parts.push('[LANGUAGE_INSTRUCTIONS]', agentConfig.languageInstructions.trim(), '');
  }

  if (agentConfig.toolBehaviors?.trim()) {
    parts.push('[TOOL_BEHAVIORS]', agentConfig.toolBehaviors.trim(), '');
  }

  if (agentConfig.eCommerceCapabilities?.trim()) {
    parts.push('[E_COMMERCE_CAPABILITIES]', agentConfig.eCommerceCapabilities.trim(), '');
  }

  return finalizeSectionResult({
    sectionId: SECTION_ID,
    marker: MARKER,
    text: parts.join('\n').trimEnd(),
    budgetTokens,
  });
}
