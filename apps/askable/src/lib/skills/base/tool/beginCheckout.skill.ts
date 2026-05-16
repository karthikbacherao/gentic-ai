import type { ResolvedSkillPackage, SkillDefinition } from '@/lib/skills/types';

const TENANT_ENHANCEMENT_HEADING = `## Tenant Enhancement`;

const AGENT_INSTRUCTIONS = `
## When to use
- Use when user explicitly asks to proceed with purchase.
- Prefer after cart has at least one item.
`.trim();

export const beginCheckoutSkill: SkillDefinition = {
  skillKey: `tool.begin_checkout`,
  displayName: `Begin Checkout`,
  version: `1.0.0`,
  type: `tool`,
  owner: `platform_ecommerce`,
  toolCall: {
    toolName: `begin_checkout`,
    allowedTools: [`begin_checkout`],
    argsSchema: { type: `object`, properties: {} },
    resultSchema: { type: `object` },
  },
  agentInstructions: AGENT_INSTRUCTIONS,
};

export function registerBeginCheckoutSkillWith(
  registry: { registerBaseSkill: (skill: SkillDefinition) => void }
): void {
  registry.registerBaseSkill(beginCheckoutSkill);
}

export function resolveBeginCheckoutForAgentSetup(
  enhancementMarkdown?: string
): ResolvedSkillPackage {
  const safeEnhancement = (enhancementMarkdown ?? ``).trim();
  const effectiveInstructions = safeEnhancement
    ? `${beginCheckoutSkill.agentInstructions}

${TENANT_ENHANCEMENT_HEADING}
${safeEnhancement}`
    : beginCheckoutSkill.agentInstructions;

  return {
    type: `tool_registrations`,
    skillKey: beginCheckoutSkill.skillKey,
    effectiveVersion: safeEnhancement
      ? `${beginCheckoutSkill.version}+enhanced`
      : beginCheckoutSkill.version,
    toolCall: beginCheckoutSkill.toolCall!,
    effectiveInstructions,
    enhancementMarkdown: safeEnhancement || undefined,
  };
}
