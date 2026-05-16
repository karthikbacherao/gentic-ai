import type { SkillDefinition } from '@/lib/skills/types';
import type { ResolvedSkillPackage } from '@/lib/skills/types';

const ACTIVITY_QUERY_AGENT_INSTRUCTIONS = `
Use this skill to retrieve agent activity and scheduled activity in a tenant-safe
way. Require tenantId and agentId, optionally filter by userId.
`.trim();

const TENANT_ENHANCEMENT_HEADING = `## Tenant Enhancement`;

export const activityQuerySkill: SkillDefinition = {
  skillKey: `system.activity_query`,
  displayName: `Activity Query`,
  version: `1.0.0`,
  type: `system`,
  owner: `platform`,
  inputSchemaRef: `schema://skills/system.activity_query/input/v1`,
  inputSchema: {
    type: `object`,
    required: [`tenantId`, `agentId`],
    properties: {
      tenantId: { type: `string` },
      agentId: { type: `string` },
      userId: { type: `string` },
      limit: { type: `integer`, minimum: 1, maximum: 200, default: 50 },
      cursor: { type: `string` },
    },
  },
  outputSchemaRef: `schema://skills/system.activity_query/output/v1`,
  outputSchema: {
    type: `object`,
    required: [`items`],
    properties: {
      items: {
        type: `array`,
      },
      nextCursor: { type: `string` },
    },
  },
  allowedTools: [`db.read.activity_log`, `db.read.scheduled_activity`],
  guardrails: { pii: `masked`, maxRows: 200 },
  agentInstructions: ACTIVITY_QUERY_AGENT_INSTRUCTIONS,
};

export function registerActivityQuerySkillWith(
  registry: { registerBaseSkill: (skill: SkillDefinition) => void }
): void {
  registry.registerBaseSkill(activityQuerySkill);
}

export function resolveActivityQueryForAgentSetup(
  enhancementMarkdown?: string
): ResolvedSkillPackage | null {
  const safeEnhancement = (enhancementMarkdown ?? '').trim();
  const effectiveInstructions = safeEnhancement
    ? `${activityQuerySkill.agentInstructions}

${TENANT_ENHANCEMENT_HEADING}
${safeEnhancement}`
    : activityQuerySkill.agentInstructions;
  return {
    type: `instructions`,
    skillKey: activityQuerySkill.skillKey,
    effectiveVersion: safeEnhancement
      ? `${activityQuerySkill.version}+enhanced`
      : activityQuerySkill.version,
    effectiveInstructions,
    enhancementMarkdown: safeEnhancement || undefined,
  };
}
