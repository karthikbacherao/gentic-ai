import type { SkillDefinition } from '@/lib/skills/types';
import type { ResolvedSkillPackage } from '@/lib/skills/types';

const SALES_ENRICHMENT_AGENT_INSTRUCTIONS = `
Enrich lead records with firmographic context and confidence score. Use only
allowlisted external lookups and return evidence-backed updates.
`.trim();

const TENANT_ENHANCEMENT_HEADING = `## Tenant Enhancement`;

export const salesLeadEnrichmentSkill: SkillDefinition = {
  skillKey: `role.sales.lead_enrichment`,
  displayName: `Sales Lead Enrichment`,
  version: `1.2.0`,
  type: `role`,
  owner: `sales_ops`,
  inputSchemaRef: `schema://skills/role.sales.lead_enrichment/input/v1`,
  inputSchema: {
    type: `object`,
    required: [`tenantId`, `leadId`],
    properties: {
      tenantId: { type: `string` },
      leadId: { type: `string` },
      companyDomain: { type: `string` },
      includeTechnographics: { type: `boolean`, default: false },
    },
  },
  outputSchemaRef: `schema://skills/role.sales.lead_enrichment/output/v1`,
  outputSchema: {
    type: `object`,
    required: [`leadId`, `confidenceScore`],
    properties: {
      leadId: { type: `string` },
      confidenceScore: { type: `number`, minimum: 0, maximum: 1 },
      suggestedUpdates: { type: `object` },
    },
  },
  allowedTools: [`crm.lookup_contact`, `web.domain_profile`],
  guardrails: { externalCalls: `allowlisted`, requireReason: true },
  agentInstructions: SALES_ENRICHMENT_AGENT_INSTRUCTIONS,
};

export function registerSalesLeadEnrichmentSkillWith(
  registry: { registerBaseSkill: (skill: SkillDefinition) => void }
): void {
  registry.registerBaseSkill(salesLeadEnrichmentSkill);
}

export function resolveSalesLeadEnrichmentForAgentSetup(
  enhancementMarkdown?: string
): ResolvedSkillPackage | null {
  const safeEnhancement = (enhancementMarkdown ?? '').trim();
  const effectiveInstructions = safeEnhancement
    ? `${salesLeadEnrichmentSkill.agentInstructions}

${TENANT_ENHANCEMENT_HEADING}
${safeEnhancement}`
    : salesLeadEnrichmentSkill.agentInstructions;
  return {
    type: `instructions`,
    skillKey: salesLeadEnrichmentSkill.skillKey,
    effectiveVersion: safeEnhancement
      ? `${salesLeadEnrichmentSkill.version}+enhanced`
      : salesLeadEnrichmentSkill.version,
    effectiveInstructions,
    enhancementMarkdown: safeEnhancement || undefined,
  };
}
