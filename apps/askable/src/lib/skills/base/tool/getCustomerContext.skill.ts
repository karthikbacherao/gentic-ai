import type { ResolvedSkillPackage, SkillDefinition } from '@/lib/skills/types';

const TENANT_ENHANCEMENT_HEADING = `## Tenant Enhancement`;

const AGENT_INSTRUCTIONS = `
## When to use
- Use when customer-specific context is needed for an answer.
- Prefer this over generic policy responses for account questions.
`.trim();

export const getCustomerContextSkill: SkillDefinition = {
  skillKey: `tool.get_customer_context`,
  displayName: `Get Customer Context`,
  version: `1.0.0`,
  type: `tool`,
  owner: `platform_voice`,
  toolCall: {
    toolName: `get_customer_context`,
    allowedTools: [`get_customer_context`],
    argsSchema: {
      type: `object`,
      required: [`customerId`, `question`],
      properties: {
        customerId: { type: `string` },
        question: { type: `string` },
        source: { type: `string` },
        knowledgeSourceId: { type: `string` },
        userDataEndpoint: { type: `string` },
        additionalFilters: { type: `object` },
      },
    },
    resultSchema: { type: `object` },
  },
  agentInstructions: AGENT_INSTRUCTIONS,
};

export function registerGetCustomerContextSkillWith(
  registry: { registerBaseSkill: (skill: SkillDefinition) => void }
): void {
  registry.registerBaseSkill(getCustomerContextSkill);
}

export function resolveGetCustomerContextForAgentSetup(
  enhancementMarkdown?: string
): ResolvedSkillPackage {
  const safeEnhancement = (enhancementMarkdown ?? ``).trim();
  const effectiveInstructions = safeEnhancement
    ? `${getCustomerContextSkill.agentInstructions}

${TENANT_ENHANCEMENT_HEADING}
${safeEnhancement}`
    : getCustomerContextSkill.agentInstructions;

  return {
    type: `tool_registrations`,
    skillKey: getCustomerContextSkill.skillKey,
    effectiveVersion: safeEnhancement
      ? `${getCustomerContextSkill.version}+enhanced`
      : getCustomerContextSkill.version,
    toolCall: getCustomerContextSkill.toolCall!,
    effectiveInstructions,
    enhancementMarkdown: safeEnhancement || undefined,
  };
}
