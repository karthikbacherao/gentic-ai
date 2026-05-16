import type { ResolvedSkillPackage, SkillDefinition } from '@/lib/skills/types';

const TENANT_ENHANCEMENT_HEADING = `## Tenant Enhancement`;

const AGENT_INSTRUCTIONS = `
## When to use
- Call once all required form fields are collected and updated.
- Do not ask for confirmation if completion criteria are met.
`.trim();

export const submitFormSkill: SkillDefinition = {
  skillKey: `tool.submit_form`,
  displayName: `Submit Form`,
  version: `1.0.0`,
  type: `tool`,
  owner: `platform_voice`,
  toolCall: {
    toolName: `submit_form`,
    allowedTools: [`submit_form`],
    argsSchema: { type: `object`, properties: {} },
    resultSchema: {
      type: `object`,
      properties: {
        success: { type: `boolean` },
      },
    },
  },
  agentInstructions: AGENT_INSTRUCTIONS,
};

export function registerSubmitFormSkillWith(
  registry: { registerBaseSkill: (skill: SkillDefinition) => void }
): void {
  registry.registerBaseSkill(submitFormSkill);
}

export function resolveSubmitFormForAgentSetup(
  enhancementMarkdown?: string
): ResolvedSkillPackage {
  const safeEnhancement = (enhancementMarkdown ?? ``).trim();
  const effectiveInstructions = safeEnhancement
    ? `${submitFormSkill.agentInstructions}

${TENANT_ENHANCEMENT_HEADING}
${safeEnhancement}`
    : submitFormSkill.agentInstructions;

  return {
    type: `tool_registrations`,
    skillKey: submitFormSkill.skillKey,
    effectiveVersion: safeEnhancement
      ? `${submitFormSkill.version}+enhanced`
      : submitFormSkill.version,
    toolCall: submitFormSkill.toolCall!,
    effectiveInstructions,
    enhancementMarkdown: safeEnhancement || undefined,
  };
}
