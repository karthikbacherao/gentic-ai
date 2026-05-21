import type { SkillDefinition } from '@/lib/skills/types';
import type { ResolvedSkillPackage } from '@/lib/skills/types';

const CRM_UPDATE_DESCRIPTION_FOR_MODEL =
  `Updates an existing CRM contact record; only allowlisted fields may change.`;

const CRM_UPDATE_AGENT_INSTRUCTIONS = `
## When to use
- User explicitly wants to change saved contact details you are allowed to edit.
- Never call without a clear user or system-authorized reason in \`reason\`.

## How to call
- Map request to only allowlisted fields: email, phone, lifecycleStage.
- If user asks for unsupported fields, refuse and explain limits.

## After tool returns
- Confirm what changed; include audit reference in internal logs.
`;

const TENANT_ENHANCEMENT_HEADING = `## Tenant Enhancement`;

export const crmUpdateContactSkill: SkillDefinition = {
  skillKey: `tool.crm.update_contact`,
  displayName: `CRM Update Contact`,
  version: `1.0.0`,
  type: `tool`,
  owner: `platform_integrations`,
  toolCall: {
    toolName: `crm.update_contact`,
    allowedTools: [`crm.update_contact`],
    integrationOpId: `crm.contacts.update`,
    descriptionForModel: CRM_UPDATE_DESCRIPTION_FOR_MODEL,
    argsSchema: {
      type: `object`,
      required: [`tenantId`, `connectionId`, `contactId`, `updates`],
      properties: {
        tenantId: { type: `string` },
        connectionId: {
          type: `string`,
          description:
            `Integration connection id; required when tenant has multiple CRM connections.`,
        },
        contactId: { type: `string` },
        updates: {
          type: `object`,
          properties: {
            email: { type: `string`, format: `email` },
            phone: { type: `string` },
            lifecycleStage: { type: `string` },
          },
          additionalProperties: false,
        },
        reason: { type: `string` },
      },
    },
    resultSchema: {
      type: `object`,
      required: [`success`, `contactId`],
      properties: {
        success: { type: `boolean` },
        contactId: { type: `string` },
        updatedFields: { type: `array` },
        auditRef: { type: `string` },
      },
    },
    guardrails: {
      requireReason: true,
      allowlistedFields: [`email`, `phone`, `lifecycleStage`],
    },
    registration: {
      timeoutMs: 8000,
      retryPolicy: { maxAttempts: 2, backoffMs: 250 },
    },
  },
  agentInstructions: CRM_UPDATE_AGENT_INSTRUCTIONS,
};

export function registerCrmUpdateContactSkillWith(
  registry: { registerBaseSkill: (skill: SkillDefinition) => void }
): void {
  registry.registerBaseSkill(crmUpdateContactSkill);
}

export function resolveCrmUpdateContactForAgentSetup(
  enhancementMarkdown?: string
): ResolvedSkillPackage | null {
  const safeEnhancement = (enhancementMarkdown ?? '').trim();
  const effectiveInstructions = safeEnhancement
    ? `${crmUpdateContactSkill.agentInstructions}

${TENANT_ENHANCEMENT_HEADING}
${safeEnhancement}`
    : crmUpdateContactSkill.agentInstructions;

  if (!crmUpdateContactSkill.toolCall) {
    return null;
  }

  return {
    type: `tool_registrations`,
    skillKey: crmUpdateContactSkill.skillKey,
    effectiveVersion: safeEnhancement
      ? `${crmUpdateContactSkill.version}+enhanced`
      : crmUpdateContactSkill.version,
    toolCall: crmUpdateContactSkill.toolCall,
    effectiveInstructions,
    enhancementMarkdown: safeEnhancement || undefined,
  };
}
