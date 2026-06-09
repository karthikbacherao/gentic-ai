/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module user-section/context/long-term/build-long-term-context
 *
 * Builds `[LONG_TERM_CONTEXT]` from AgentMem user profile and conversation summaries.
 */

import { finalizeSectionResult } from '../../sizing-report';
import type { LongTermContextInput, SectionBuildResult } from '../../types';

const SECTION_ID = 'long_term_context';
const MARKER = '[LONG_TERM_CONTEXT]';

/**
 * Assemble long-term user memory: profile summary, stable facts, and last five conversations.
 *
 * @param input - User summary, stable facts, and conversation summaries from AgentMem.
 * @param budgetTokens - AgentMem shared pool budget hint.
 */
export function buildLongTermContext(
  input: LongTermContextInput,
  budgetTokens: number,
): SectionBuildResult {
  const parts: string[] = [MARKER, ''];

  const hasUserSummary = Boolean(input.userSummary?.trim());
  const hasFacts = input.stableFacts.length > 0;
  const hasConversations = input.conversationSummaries.length > 0;

  if (!hasUserSummary && !hasFacts && !hasConversations) {
    parts.push('[LONG_TERM_CONTEXT: no long-term memory on file for this user.]');
    return finalizeSectionResult({
      sectionId: SECTION_ID,
      marker: MARKER,
      text: parts.join('\n'),
      budgetTokens,
      extraWarnings: [
        {
          code: 'EMPTY_SECTION',
          sectionId: SECTION_ID,
          message: 'Long-term context has no memory data',
          estimatedTokens: 0,
          budgetTokens,
        },
      ],
    });
  }

  parts.push('User summary:');
  if (hasUserSummary) {
    parts.push(`- ${input.userSummary!.trim()}`);
  } else {
    parts.push('- (No user profile summary available.)');
  }
  parts.push('');

  parts.push('Stable facts and preferences:');
  if (hasFacts) {
    const sorted = [...input.stableFacts].sort((a, b) => {
      if (a.importance === b.importance) return 0;
      if (a.importance === 'high') return -1;
      if (b.importance === 'high') return 1;
      return 0;
    });
    for (const fact of sorted) {
      parts.push(`- ${fact.text.trim()}`);
    }
  } else {
    parts.push('- (No stable facts recorded.)');
  }
  parts.push('');

  parts.push('Recent conversations (last 5):');
  if (hasConversations) {
    const recent = input.conversationSummaries.slice(0, 5);
    recent.forEach((conv, index) => {
      const dateLabel = conv.endedAt ? `[${conv.endedAt}]` : `[conversation ${index + 1}]`;
      parts.push(`${index + 1}. ${dateLabel} ${conv.summary.trim()}`);
    });
  } else {
    parts.push('- (No prior conversation summaries.)');
  }

  return finalizeSectionResult({
    sectionId: SECTION_ID,
    marker: MARKER,
    text: parts.join('\n'),
    budgetTokens,
  });
}
