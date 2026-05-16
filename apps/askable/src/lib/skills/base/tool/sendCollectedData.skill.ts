import type { ResolvedSkillPackage, SkillDefinition } from '@/lib/skills/types';

const TENANT_ENHANCEMENT_HEADING = `## Tenant Enhancement`;

const AGENT_INSTRUCTIONS = `
## When to use
- Use when required lead/customer details are collected.
- Call immediately in the same response once qualification is complete.

## Required behavior
- Do not defer this call to a later turn.
- If call is skipped, collected details may be lost.
`.trim();

export const sendCollectedDataSkill: SkillDefinition = {
  skillKey: `tool.send_collected_data`,
  displayName: `Send Collected Data`,
  version: `1.0.0`,
  type: `tool`,
  owner: `platform_voice`,
  toolCall: {
    toolName: `send_collected_data`,
    allowedTools: [`send_collected_data`],
    argsSchema: {
      type: `object`,
      properties: {
        name: { type: `string` },
        email: { type: `string` },
        phone: { type: `string` },
        qualifiers: { type: `string` },
        otherData: { type: `string` },
      },
    },
    resultSchema: {
      type: `object`,
      properties: {
        success: { type: `boolean` },
      },
    },
  },
  agentInstructions: AGENT_INSTRUCTIONS,
};

export function registerSendCollectedDataSkillWith(
  registry: { registerBaseSkill: (skill: SkillDefinition) => void }
): void {
  registry.registerBaseSkill(sendCollectedDataSkill);
}

export function resolveSendCollectedDataForAgentSetup(
  enhancementMarkdown?: string
): ResolvedSkillPackage {
  const safeEnhancement = (enhancementMarkdown ?? ``).trim();
  const effectiveInstructions = safeEnhancement
    ? `${sendCollectedDataSkill.agentInstructions}

${TENANT_ENHANCEMENT_HEADING}
${safeEnhancement}`
    : sendCollectedDataSkill.agentInstructions;

  return {
    type: `tool_registrations`,
    skillKey: sendCollectedDataSkill.skillKey,
    effectiveVersion: safeEnhancement
      ? `${sendCollectedDataSkill.version}+enhanced`
      : sendCollectedDataSkill.version,
    toolCall: sendCollectedDataSkill.toolCall!,
    effectiveInstructions,
    enhancementMarkdown: safeEnhancement || undefined,
  };
}
