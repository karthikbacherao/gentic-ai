/**
 * [HANDOFF] user-section block injected when handoff is enabled.
 */

import type { HandoffConfig } from '@/lib/db/agentConfig';

const DEFAULT_GUIDELINES = [
  'Human handoff is enabled for this agent.',
  'Hand off when: (1) the user explicitly asks for a human, person, sales/support agent, or manager;',
  '(2) the user shows clear frustration, anger, agitation, or repeated dissatisfaction after you tried to help;',
  '(3) a high-intent lead wants to talk to someone now.',
  'Website/widget: collect the full phone number in E.164 (with country code), then call request_sales_callback in the SAME turn. Tell them they will receive a callback shortly.',
  'Live phone call: call transfer_to_agent with a short summary (intent, frustration reason, key details) in the SAME turn, then briefly tell the caller you are connecting them.',
  'If you resolved the issue without a human, call decline_handoff before ending.',
  'Never claim you transferred or scheduled a callback without actually invoking the tool in that response.',
].join(' ');

export function buildHandoffPromptBlock(handoffConfig?: HandoffConfig | null): string {
  const parts: string[] = ['[HANDOFF]', ''];
  const guidelines = handoffConfig?.qualificationConfig?.guidelines?.trim() || DEFAULT_GUIDELINES;
  parts.push('Guidelines:', guidelines, '');

  const questions = handoffConfig?.qualificationConfig?.questions?.filter((q) => q?.trim()) ?? [];
  if (questions.length > 0) {
    parts.push('Qualifying questions to ask when appropriate (natural order):');
    questions.forEach((q, i) => parts.push(`${i + 1}. ${q.trim()}`));
    const min =
      typeof handoffConfig?.qualificationConfig?.minAnswers === 'number'
        ? handoffConfig.qualificationConfig.minAnswers
        : 0;
    if (min > 0) {
      parts.push(`Collect at least ${min} answer(s) when time allows before transferring.`);
    }
    parts.push(
      'When calling transfer_to_agent, pass qualifyingResults as key/value answers you collected.',
      '',
    );
  }

  parts.push(
    'Tools:',
    '- request_sales_callback(phone, name?): website/callback path',
    '- transfer_to_agent(summary?, qualifyingResults?): live phone warm transfer',
    '- decline_handoff(): resolved without human',
  );

  return parts.join('\n');
}
