import type { ResolvedSkillPackage, SkillDefinition } from '@/lib/skills/types';

const TENANT_ENHANCEMENT_HEADING = `## Tenant Enhancement`;

const AGENT_INSTRUCTIONS = `
## When to use
- Call as soon as user provides a form field value.
- Use exact fieldName expected by the active form schema.
`.trim();

export const updateFormFieldSkill: SkillDefinition = {
  skillKey: `tool.update_form_field`,
  displayName: `Update Form Field`,
  version: `1.0.0`,
  type: `tool`,
  owner: `platform_voice`,
  toolCall: {
    toolName: `update_form_field`,
    allowedTools: [`update_form_field`],
    argsSchema: {
      type: `object`,
      required: [`fieldName`, `value`],
      properties: {
        fieldName: { type: `string` },
        value: { type: `string` },
      },
    },
    resultSchema: {
      type: `object`,
      properties: {
        success: { type: `boolean` },
        error: { type: `string` },
      },
    },
  },
  agentInstructions: AGENT_INSTRUCTIONS,
};

export function registerUpdateFormFieldSkillWith(
  registry: { registerBaseSkill: (skill: SkillDefinition) => void }
): void {
  registry.registerBaseSkill(updateFormFieldSkill);
}

export function resolveUpdateFormFieldForAgentSetup(
  enhancementMarkdown?: string
): ResolvedSkillPackage {
  const safeEnhancement = (enhancementMarkdown ?? ``).trim();
  const effectiveInstructions = safeEnhancement
    ? `${updateFormFieldSkill.agentInstructions}

${TENANT_ENHANCEMENT_HEADING}
${safeEnhancement}`
    : updateFormFieldSkill.agentInstructions;

  return {
    type: `tool_registrations`,
    skillKey: updateFormFieldSkill.skillKey,
    effectiveVersion: safeEnhancement
      ? `${updateFormFieldSkill.version}+enhanced`
      : updateFormFieldSkill.version,
    toolCall: updateFormFieldSkill.toolCall!,
    effectiveInstructions,
    enhancementMarkdown: safeEnhancement || undefined,
  };
}
