import type { AgentPromptContext, PromptSection } from './types';
import { getRoleSections, getValueSectionsList } from '../resolvers';

const AGENT_VALUES_BASE = `
[AGENT_VALUES]

Agentic values that shape how agents prioritize actions and make decisions.
These values enable the creation of agents that not only adhere to defined
principles but also exhibit behaviors aligned with organizational objectives.

How to use this section:
- Role base values (below) define core priorities and decision patterns for
  the selected role (e.g. Customer Support, Sales). They establish how the
  agent weighs empathy, resolution, sales pressure, and long term relationship
  building when choosing actions.
- Value overlays (below) add optional behavior modifiers (e.g. regional
  style, tone, proactivity, goal orientation). When multiple value overlays are
  configured, they combine to refine how the agent sounds and decides, while
  still respecting role base values and system principles.
- Together, role base values and value overlays determine how the agent
  behaves in different situations; always apply them in line with System
  Principles and Guardrails.

Role base values and decision patterns:
{{+ROLE_BASE_VALUES+}}

Value overlays:
{{+VALUE_OVERLAYS+}}
`.trim();

function buildRoleBaseValues(context: AgentPromptContext): string {
  const roleSections = getRoleSections(context);
  if (roleSections) return roleSections.baseValues;
  return [
    '- Use balanced behavior consistent with the configured role: prioritize',
    '  clarity, safety, and user benefit.',
  ].join('\n');
}

function buildValueOverlays(context: AgentPromptContext): string {
  const valueSectionsList = getValueSectionsList(context);
  if (valueSectionsList.length > 0) {
    return valueSectionsList
      .map((s) => [s.agentValues, s.valueOverlay].filter(Boolean).join('\n\n'))
      .filter(Boolean)
      .join('\n\n');
  }
  return [
    '- No specific value overlays are configured. Use balanced behavior',
    '  consistent with the role and industry without extreme sales pressure',
    '  or passivity.',
  ].join('\n');
}

export function buildAgentValues(context: AgentPromptContext): PromptSection {
  const content = AGENT_VALUES_BASE
    .replace('{{+ROLE_BASE_VALUES+}}', buildRoleBaseValues(context))
    .replace('{{+VALUE_OVERLAYS+}}', buildValueOverlays(context));

  return {
    sectionId: 'agent_values',
    content,
  };
}

