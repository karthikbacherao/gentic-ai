import type { ResolvedSkillPackage, SkillDefinition } from '@/lib/skills/types';

const TENANT_ENHANCEMENT_HEADING = `## Tenant Enhancement`;

const AGENT_INSTRUCTIONS = `
## When to use
- Use when user wants recommendation sent over email/SMS/WhatsApp.
- Require core product fields before calling.
`.trim();

export const sendProductRecommendationSkill: SkillDefinition = {
  skillKey: `tool.send_product_recommendation`,
  displayName: `Send Product Recommendation`,
  version: `1.0.0`,
  type: `tool`,
  owner: `platform_ecommerce`,
  toolCall: {
    toolName: `send_product_recommendation`,
    allowedTools: [`send_product_recommendation`],
    argsSchema: {
      type: `object`,
      required: [`productId`, `productTitle`, `productUrl`],
      properties: {
        productId: { type: `string` },
        productTitle: { type: `string` },
        productUrl: { type: `string` },
        customerEmail: { type: `string` },
        customerPhone: { type: `string` },
        message: { type: `string` },
      },
    },
    resultSchema: { type: `object` },
  },
  agentInstructions: AGENT_INSTRUCTIONS,
};

export function registerSendProductRecommendationSkillWith(
  registry: { registerBaseSkill: (skill: SkillDefinition) => void }
): void {
  registry.registerBaseSkill(sendProductRecommendationSkill);
}

export function resolveSendProductRecommendationForAgentSetup(
  enhancementMarkdown?: string
): ResolvedSkillPackage {
  const safeEnhancement = (enhancementMarkdown ?? ``).trim();
  const effectiveInstructions = safeEnhancement
    ? `${sendProductRecommendationSkill.agentInstructions}

${TENANT_ENHANCEMENT_HEADING}
${safeEnhancement}`
    : sendProductRecommendationSkill.agentInstructions;

  return {
    type: `tool_registrations`,
    skillKey: sendProductRecommendationSkill.skillKey,
    effectiveVersion: safeEnhancement
      ? `${sendProductRecommendationSkill.version}+enhanced`
      : sendProductRecommendationSkill.version,
    toolCall: sendProductRecommendationSkill.toolCall!,
    effectiveInstructions,
    enhancementMarkdown: safeEnhancement || undefined,
  };
}
