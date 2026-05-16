import type { ResolvedSkillPackage, SkillDefinition } from '@/lib/skills/types';

const TENANT_ENHANCEMENT_HEADING = `## Tenant Enhancement`;

const AGENT_INSTRUCTIONS = `
## When to use
- Use only when user explicitly requests a callback.

## Preconditions
- Ensure phone is in E.164 format (+ and country code).
- Call \`send_collected_data\` successfully before this tool.
`.trim();

export const requestSalesCallbackSkill: SkillDefinition = {
  skillKey: `tool.request_sales_callback`,
  displayName: `Request Sales Callback`,
  version: `1.0.0`,
  type: `tool`,
  owner: `platform_voice`,
  toolCall: {
    toolName: `request_sales_callback`,
    allowedTools: [`request_sales_callback`],
    argsSchema: {
      type: `object`,
      required: [`phone`],
      properties: {
        phone: { type: `string` },
        name: { type: `string` },
      },
    },
    resultSchema: {
      type: `object`,
      properties: {
        success: { type: `boolean` },
        message: { type: `string` },
        error: { type: `string` },
      },
    },
    guardrails: {
      requiresPriorToolSuccess: `send_collected_data`,
      phoneFormat: `E.164`,
    },
  },
  agentInstructions: AGENT_INSTRUCTIONS,
};

export function registerRequestSalesCallbackSkillWith(
  registry: { registerBaseSkill: (skill: SkillDefinition) => void }
): void {
  registry.registerBaseSkill(requestSalesCallbackSkill);
}

export function resolveRequestSalesCallbackForAgentSetup(
  enhancementMarkdown?: string
): ResolvedSkillPackage {
  const safeEnhancement = (enhancementMarkdown ?? ``).trim();
  const effectiveInstructions = safeEnhancement
    ? `${requestSalesCallbackSkill.agentInstructions}

${TENANT_ENHANCEMENT_HEADING}
${safeEnhancement}`
    : requestSalesCallbackSkill.agentInstructions;

  return {
    type: `tool_registrations`,
    skillKey: requestSalesCallbackSkill.skillKey,
    effectiveVersion: safeEnhancement
      ? `${requestSalesCallbackSkill.version}+enhanced`
      : requestSalesCallbackSkill.version,
    toolCall: requestSalesCallbackSkill.toolCall!,
    effectiveInstructions,
    enhancementMarkdown: safeEnhancement || undefined,
  };
}
