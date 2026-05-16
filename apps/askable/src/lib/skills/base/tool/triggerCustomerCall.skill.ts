import type { ResolvedSkillPackage, SkillDefinition } from '@/lib/skills/types';

const TENANT_ENHANCEMENT_HEADING = `## Tenant Enhancement`;

const AGENT_INSTRUCTIONS = `
## When to use
- Use when user asks for callback or phone follow-up.
- Capture a clear reason before invoking.
`.trim();

export const triggerCustomerCallSkill: SkillDefinition = {
  skillKey: `tool.trigger_customer_call`,
  displayName: `Trigger Customer Call`,
  version: `1.0.0`,
  type: `tool`,
  owner: `platform_voice`,
  toolCall: {
    toolName: `trigger_customer_call`,
    allowedTools: [`trigger_customer_call`],
    argsSchema: {
      type: `object`,
      required: [`customerPhone`, `reason`],
      properties: {
        customerPhone: { type: `string` },
        reason: { type: `string` },
        productId: { type: `string` },
        productTitle: { type: `string` },
      },
    },
    resultSchema: { type: `object` },
  },
  agentInstructions: AGENT_INSTRUCTIONS,
};

export function registerTriggerCustomerCallSkillWith(
  registry: { registerBaseSkill: (skill: SkillDefinition) => void }
): void {
  registry.registerBaseSkill(triggerCustomerCallSkill);
}

export function resolveTriggerCustomerCallForAgentSetup(
  enhancementMarkdown?: string
): ResolvedSkillPackage {
  const safeEnhancement = (enhancementMarkdown ?? ``).trim();
  const effectiveInstructions = safeEnhancement
    ? `${triggerCustomerCallSkill.agentInstructions}

${TENANT_ENHANCEMENT_HEADING}
${safeEnhancement}`
    : triggerCustomerCallSkill.agentInstructions;

  return {
    type: `tool_registrations`,
    skillKey: triggerCustomerCallSkill.skillKey,
    effectiveVersion: safeEnhancement
      ? `${triggerCustomerCallSkill.version}+enhanced`
      : triggerCustomerCallSkill.version,
    toolCall: triggerCustomerCallSkill.toolCall!,
    effectiveInstructions,
    enhancementMarkdown: safeEnhancement || undefined,
  };
}
