import type { ResolvedSkillPackage, SkillDefinition } from '@/lib/skills/types';

const TENANT_ENHANCEMENT_HEADING = `## Tenant Enhancement`;

const AGENT_INSTRUCTIONS = `
## When to use
- Use after selecting a concrete product variant.
- Confirm quantity and variant id before calling.
`.trim();

export const addToCartSkill: SkillDefinition = {
  skillKey: `tool.add_to_cart`,
  displayName: `Add To Cart`,
  version: `1.0.0`,
  type: `tool`,
  owner: `platform_ecommerce`,
  toolCall: {
    toolName: `add_to_cart`,
    allowedTools: [`add_to_cart`],
    argsSchema: {
      type: `object`,
      required: [`variantId`],
      properties: {
        variantId: { type: `string` },
        quantity: { type: `number` },
      },
    },
    resultSchema: { type: `object` },
  },
  agentInstructions: AGENT_INSTRUCTIONS,
};

export function registerAddToCartSkillWith(
  registry: { registerBaseSkill: (skill: SkillDefinition) => void }
): void {
  registry.registerBaseSkill(addToCartSkill);
}

export function resolveAddToCartForAgentSetup(
  enhancementMarkdown?: string
): ResolvedSkillPackage {
  const safeEnhancement = (enhancementMarkdown ?? ``).trim();
  const effectiveInstructions = safeEnhancement
    ? `${addToCartSkill.agentInstructions}

${TENANT_ENHANCEMENT_HEADING}
${safeEnhancement}`
    : addToCartSkill.agentInstructions;

  return {
    type: `tool_registrations`,
    skillKey: addToCartSkill.skillKey,
    effectiveVersion: safeEnhancement
      ? `${addToCartSkill.version}+enhanced`
      : addToCartSkill.version,
    toolCall: addToCartSkill.toolCall!,
    effectiveInstructions,
    enhancementMarkdown: safeEnhancement || undefined,
  };
}
