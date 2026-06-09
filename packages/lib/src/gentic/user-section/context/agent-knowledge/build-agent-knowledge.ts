/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module user-section/context/agent-knowledge/build-agent-knowledge
 *
 * Builds and formats `[AGENT_KNOWLEDGE]` from Knowledge Graph digest regions.
 */

import { finalizeSectionResult } from '../../sizing-report';
import type { AgentKnowledgeCategory, AgentKnowledgeInput, SectionBuildResult } from '../../types';

const SECTION_ID = 'agent_knowledge';
const MARKER = '[AGENT_KNOWLEDGE]';

const CATEGORY_LABELS: Record<AgentKnowledgeCategory, string> = {
  business: 'About the business',
  products: 'Products',
  services: 'Services',
  policies: 'Policies and compliance',
  other: 'Policies and other',
};

/**
 * Assemble agent knowledge text grouped by business/products/services categories.
 *
 * @param input - KG digest regions scoped to tenant/agent.
 * @param budgetTokens - Agent knowledge token budget (default 2,000).
 */
export function buildAgentKnowledge(
  input: AgentKnowledgeInput,
  budgetTokens: number,
): SectionBuildResult {
  if (input.regions.length === 0) {
    const text = [
      MARKER,
      '',
      '[AGENT_KNOWLEDGE: no knowledge graph context retrieved for this session.]',
    ].join('\n');
    return finalizeSectionResult({
      sectionId: SECTION_ID,
      marker: MARKER,
      text,
      budgetTokens,
      extraWarnings: [
        {
          code: 'EMPTY_SECTION',
          sectionId: SECTION_ID,
          message: 'Agent knowledge has no KG regions',
          estimatedTokens: 0,
          budgetTokens,
        },
      ],
    });
  }

  const grouped = new Map<AgentKnowledgeCategory, typeof input.regions>();
  for (const region of input.regions) {
    const category: AgentKnowledgeCategory = region.category ?? 'other';
    const list = grouped.get(category) ?? [];
    list.push(region);
    grouped.set(category, list);
  }

  const order: AgentKnowledgeCategory[] = ['business', 'products', 'services', 'policies', 'other'];
  const parts: string[] = [MARKER, ''];

  for (const category of order) {
    const regions = grouped.get(category);
    if (!regions?.length) continue;

    parts.push(`${CATEGORY_LABELS[category]}:`);
    const sorted = [...regions].sort((a, b) => a.title.localeCompare(b.title));
    for (const region of sorted) {
      const content = region.content.trim();
      if (content.length > 200) {
        parts.push(`- ${region.title}: ${content}`);
      } else {
        parts.push(`- ${content || region.title}`);
      }
    }
    parts.push('');
  }

  return finalizeSectionResult({
    sectionId: SECTION_ID,
    marker: MARKER,
    text: parts.join('\n').trimEnd(),
    budgetTokens,
  });
}

/**
 * Rules-based formatting transform — rebuild grouped structure from input.
 *
 * @param input - KG digest regions.
 * @param budgetTokens - Agent knowledge token budget.
 */
export function transformAgentKnowledgeFromInput(
  input: AgentKnowledgeInput,
  budgetTokens: number,
): SectionBuildResult {
  return buildAgentKnowledge(input, budgetTokens);
}
