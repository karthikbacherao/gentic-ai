import type { ResolvedSkillPackage, SkillDefinition } from '@/lib/skills/types';

const TENANT_ENHANCEMENT_HEADING = `## Tenant Enhancement`;

const AGENT_INSTRUCTIONS = `
## When to use
- Use for dashboard-focused answers where tab context improves comprehension.
- Continue conversational answer while invoking this tool.
`.trim();

export const navigateDashboardTabSkill: SkillDefinition = {
  skillKey: `tool.navigate_dashboard_tab`,
  displayName: `Navigate Dashboard Tab`,
  version: `1.0.0`,
  type: `tool`,
  owner: `platform_voice`,
  toolCall: {
    toolName: `navigate_dashboard_tab`,
    allowedTools: [`navigate_dashboard_tab`],
    argsSchema: {
      type: `object`,
      required: [`tabId`],
      properties: {
        tabId: { type: `string` },
        reason: { type: `string` },
        focusSectionId: { type: `string` },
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

export function registerNavigateDashboardTabSkillWith(
  registry: { registerBaseSkill: (skill: SkillDefinition) => void }
): void {
  registry.registerBaseSkill(navigateDashboardTabSkill);
}

export function resolveNavigateDashboardTabForAgentSetup(
  enhancementMarkdown?: string
): ResolvedSkillPackage {
  const safeEnhancement = (enhancementMarkdown ?? ``).trim();
  const effectiveInstructions = safeEnhancement
    ? `${navigateDashboardTabSkill.agentInstructions}

${TENANT_ENHANCEMENT_HEADING}
${safeEnhancement}`
    : navigateDashboardTabSkill.agentInstructions;

  return {
    type: `tool_registrations`,
    skillKey: navigateDashboardTabSkill.skillKey,
    effectiveVersion: safeEnhancement
      ? `${navigateDashboardTabSkill.version}+enhanced`
      : navigateDashboardTabSkill.version,
    toolCall: navigateDashboardTabSkill.toolCall!,
    effectiveInstructions,
    enhancementMarkdown: safeEnhancement || undefined,
  };
}
