import type { AgentPromptContext } from './system/types';
import { buildSystemPrinciples } from './system/system-principles';
import { buildVoiceAgentGuidelines } from './system/voice-agent-guidelines';
import { buildToolCallBehaviors } from './system/tool-call-behaviors';
import { buildAgentValues } from './system/agent-values';
import { buildCompliance } from './system/compliance';
import { buildGuardrails } from './system/guardrails';

/**
 * Builds the full System Section string by composing principles, voice
 * guidelines, tool-call behaviors, agent values, compliance, and guardrails. Guardrails
 * are always last to mark the boundary before the User Section.
 */
export function buildSystemSection(context: AgentPromptContext): string {
  const sections: string[] = [
    buildSystemPrinciples(context).content,
    buildVoiceAgentGuidelines(context).content,
    buildToolCallBehaviors(context).content,
    buildAgentValues(context).content,
  ];

  if (context.complianceEnabled) {
    sections.push(buildCompliance(context).content);
  }

  sections.push(buildGuardrails().content);
  return sections.join('\n\n\n');
}
