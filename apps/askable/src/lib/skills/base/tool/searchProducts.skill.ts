import type { ResolvedSkillPackage, SkillDefinition } from '@/lib/skills/types';

const TENANT_ENHANCEMENT_HEADING = `## Tenant Enhancement`;

const AGENT_INSTRUCTIONS = `
## When to use
- Use for product discovery and filtering queries.
- Gather user intent before calling to improve relevance.
`.trim();

export const searchProductsSkill: SkillDefinition = {
  skillKey: `tool.search_products`,
  displayName: `Search Products`,
  version: `1.0.0`,
  type: `tool`,
  owner: `platform_ecommerce`,
  toolCall: {
    toolName: `search_products`,
    allowedTools: [`search_products`],
    argsSchema: {
      type: `object`,
      required: [`query`],
      properties: {
        query: { type: `string` },
        limit: { type: `number` },
      },
    },
    resultSchema: { type: `object` },
  },
  agentInstructions: AGENT_INSTRUCTIONS,
};

export function registerSearchProductsSkillWith(
  registry: { registerBaseSkill: (skill: SkillDefinition) => void }
): void {
  registry.registerBaseSkill(searchProductsSkill);
}

export function resolveSearchProductsForAgentSetup(
  enhancementMarkdown?: string
): ResolvedSkillPackage {
  const safeEnhancement = (enhancementMarkdown ?? ``).trim();
  const effectiveInstructions = safeEnhancement
    ? `${searchProductsSkill.agentInstructions}

${TENANT_ENHANCEMENT_HEADING}
${safeEnhancement}`
    : searchProductsSkill.agentInstructions;

  return {
    type: `tool_registrations`,
    skillKey: searchProductsSkill.skillKey,
    effectiveVersion: safeEnhancement
      ? `${searchProductsSkill.version}+enhanced`
      : searchProductsSkill.version,
    toolCall: searchProductsSkill.toolCall!,
    effectiveInstructions,
    enhancementMarkdown: safeEnhancement || undefined,
  };
}
