/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module user-section/context/short-term/build-short-term-context
 *
 * Builds `[SHORT_TERM_CONTEXT]` from session notes and workflow execution state.
 */

import { finalizeSectionResult } from '../../sizing-report';
import type { SectionBuildResult, ShortTermContextInput } from '../../types';

const SECTION_ID = 'short_term_context';
const MARKER = '[SHORT_TERM_CONTEXT]';

/**
 * Assemble short-term session state structured for agent next-action guidance.
 *
 * @param input - Session notes and optional active workflow state.
 * @param budgetTokens - AgentMem shared pool budget hint.
 */
export function buildShortTermContext(
  input: ShortTermContextInput,
  budgetTokens: number,
): SectionBuildResult {
  const hasWorkflow = Boolean(input.workflowState);
  const hasNotes = input.sessionNotes.length > 0;

  if (!hasWorkflow && !hasNotes) {
    const text = [
      MARKER,
      '',
      '[SHORT_TERM_CONTEXT: no active session state on file.]',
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
          message: 'Short-term context has no session data',
          estimatedTokens: 0,
          budgetTokens,
        },
      ],
    });
  }

  const sortedNotes = [...input.sessionNotes].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );
  const latestNote = sortedNotes[0]?.text.trim();

  const parts: string[] = [MARKER, '', 'Most recent state:'];
  if (latestNote) {
    parts.push(`- ${latestNote}`);
  } else if (input.workflowState) {
    parts.push(`- Workflow "${input.workflowState.workflowName}" is ${input.workflowState.status}.`);
  } else {
    parts.push('- (No recent session notes.)');
  }
  parts.push('');

  parts.push('Active workflow:');
  if (input.workflowState) {
    const wf = input.workflowState;
    parts.push(`- Name: ${wf.workflowName}`);
    parts.push(`- Status: ${wf.status}`);
    if (wf.currentStep?.trim()) {
      parts.push(`- Current step: ${wf.currentStep.trim()}`);
    }
    if (wf.pendingActions.length > 0) {
      parts.push('- Pending:');
      for (const action of wf.pendingActions) {
        parts.push(`  - ${action.trim()}`);
      }
    } else {
      parts.push('- Pending: (none)');
    }
  } else {
    parts.push('- (No active workflow.)');
  }
  parts.push('');

  parts.push('What the agent should do next:');
  if (input.workflowState?.pendingActions.length) {
    for (const action of input.workflowState.pendingActions) {
      parts.push(`- ${action.trim()}`);
    }
  } else if (input.workflowState?.currentStep?.trim()) {
    parts.push(`- Continue with step: ${input.workflowState.currentStep.trim()}`);
  } else {
    parts.push("- Respond to the user's current request using available tools.");
  }

  return finalizeSectionResult({
    sectionId: SECTION_ID,
    marker: MARKER,
    text: parts.join('\n'),
    budgetTokens,
  });
}
