/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module user-section/context/build-context-section
 *
 * Composes long-term, short-term, and agent knowledge blocks into `[CONTEXT_SECTION]`.
 */

import { createCombinedPoolWarning, estimateTokens } from '../sizing-report';
import type { ContextSectionInput, SectionBuildResult, UserSectionSizingConfig } from '../types';
import { transformAgentKnowledgeFromInput } from './agent-knowledge/build-agent-knowledge';
import { buildLongTermContext } from './long-term/build-long-term-context';
import { transformLongTermContext } from './long-term/transform-long-term-context';
import { transformShortTermContext } from './short-term/transform-short-term-context';

const SECTION_ID = 'context_section';
const MARKER = '[CONTEXT_SECTION]';

/** Result of building the combined context section. */
export interface ContextSectionBuildResult {
  text: string;
  blocks: SectionBuildResult[];
  estimatedTokens: number;
  budgetTokens: number;
  warnings: SectionBuildResult['warnings'];
}

/**
 * Build the full context section from AgentMem and Knowledge Graph inputs.
 *
 * @param input - Long-term, short-term, and agent knowledge inputs.
 * @param sizing - KG and AgentMem token budgets.
 */
export function buildContextSection(
  input: ContextSectionInput,
  sizing: Pick<UserSectionSizingConfig, 'agentKnowledgeMaxTokens' | 'agentMemMaxTokens'>,
): ContextSectionBuildResult {
  const longTermBuilt = buildLongTermContext(input.longTerm, sizing.agentMemMaxTokens);
  const shortTermBuilt = transformShortTermContext(input.shortTerm, sizing.agentMemMaxTokens);
  const knowledgeBuilt = transformAgentKnowledgeFromInput(
    input.agentKnowledge,
    sizing.agentKnowledgeMaxTokens,
  );

  const longTerm = transformLongTermContext(longTermBuilt);
  const shortTerm = shortTermBuilt;
  const knowledge = knowledgeBuilt;

  const blocks = [longTerm, shortTerm, knowledge];
  const memCombinedTokens = longTerm.estimatedTokens + shortTerm.estimatedTokens;
  const warnings = blocks.flatMap((b) => b.warnings);

  if (memCombinedTokens > sizing.agentMemMaxTokens) {
    warnings.push(
      createCombinedPoolWarning('agent_mem', memCombinedTokens, sizing.agentMemMaxTokens),
    );
  }

  const text = [
    MARKER,
    '',
    longTerm.text,
    '',
    shortTerm.text,
    '',
    knowledge.text,
  ].join('\n');

  const estimatedTokens = estimateTokens(text);
  const budgetTokens =
    sizing.agentMemMaxTokens + sizing.agentKnowledgeMaxTokens;

  return {
    text,
    blocks,
    estimatedTokens,
    budgetTokens,
    warnings,
  };
}

/**
 * Transform the context section (Phase 1 delegates to {@link buildContextSection}).
 */
export function transformContextSection(
  input: ContextSectionInput,
  sizing: Pick<UserSectionSizingConfig, 'agentKnowledgeMaxTokens' | 'agentMemMaxTokens'>,
): ContextSectionBuildResult {
  return buildContextSection(input, sizing);
}
