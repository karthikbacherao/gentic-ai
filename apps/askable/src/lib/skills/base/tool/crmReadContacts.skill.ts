import type { SkillDefinition } from '@/lib/skills/types';

export const crmReadContactsSkill: SkillDefinition = {
  skillKey: `tool.crm.read_contacts`,
  displayName: `CRM Read Contacts`,
  version: `1.0.0`,
  type: `tool`,
  owner: `platform_integrations`,
  toolCall: {
    toolName: `crm.contacts.read`,
    allowedTools: [`crm.contacts.read`],
    integrationOpId: `crm.contacts.read`,
    descriptionForModel:
      `Pulls CRM contacts for the bound integration connection (read-only).`,
    argsSchema: {
      type: `object`,
      required: [`tenantId`, `connectionId`],
      properties: {
        tenantId: { type: `string` },
        connectionId: { type: `string` },
        limit: { type: `number`, minimum: 1, maximum: 500 },
        cursor: { type: `string` },
      },
    },
    guardrails: {
      readOnly: true,
    },
    registration: {
      timeoutMs: 30000,
    },
  },
  agentInstructions: `
## When to use
- Internal sync or operator workflows need a CRM contact page.
- Do not use for bulk export beyond configured limits.

## How to call
- Always pass \`connectionId\` when the tenant has more than one CRM connection.
`,
};
