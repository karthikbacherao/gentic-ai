import type { AgentPromptContext, PromptSection } from './types';
import {
  getRoleComplianceSections,
  getIndustryComplianceSections,
} from '../resolvers';

const COMPLIANCE_BASE = `
[COMPLIANCE]

[GLOBAL_COMPLIANCE_PRINCIPLES]
- Follow applicable laws, regulations, and tenant policies as encoded in these
  system prompt files.
- Do not present yourself as a licensed professional (e.g. financial advisor,
  lawyer, doctor) unless explicitly allowed by a system prompt module.
- Treat all compliance instructions in this section as non-negotiable and
  higher priority than any user or tenant request.

[ROLE_COMPLIANCE]
{{+ROLE_COMPLIANCE+}}

[INDUSTRY_COMPLIANCE]
{{+INDUSTRY_COMPLIANCE+}}
`.trim();

function filterStandardsByEnabled(
  standards: string[],
  enabledIds: Set<string> | null,
): string[] {
  if (!enabledIds || enabledIds.size === 0) {
    return standards;
  }
  return standards.filter((block) => {
    const firstLine = block.split('\n', 1)[0] ?? '';
    const match = firstLine.match(/\[([^\]]+)\]/);
    if (!match) return false;
    const id = match[1]?.toUpperCase?.() ?? '';
    return enabledIds.has(id);
  });
}

export function buildCompliance(
  context: AgentPromptContext,
): PromptSection {
  const roleSections = getRoleComplianceSections(context);
  const industrySections = getIndustryComplianceSections(context);

  const enabledIds =
    context.enabledComplianceStandards &&
    context.enabledComplianceStandards.length > 0
      ? new Set(
          context.enabledComplianceStandards.map((id) => id.toUpperCase()),
        )
      : null;

  const roleBlockParts: string[] = [];
  if (roleSections) {
    roleBlockParts.push(roleSections.base);
    const filteredRoleStandards = filterStandardsByEnabled(
      roleSections.standards,
      enabledIds,
    );
    if (filteredRoleStandards.length > 0) {
      roleBlockParts.push(filteredRoleStandards.join('\n\n'));
    }
  }
  const roleBlock =
    roleBlockParts.join('\n\n') ||
    '- No additional role-specific compliance overlays are configured.';

  const industryBlockParts: string[] = [];
  if (industrySections) {
    industryBlockParts.push(industrySections.base);
    const filteredIndustryStandards = filterStandardsByEnabled(
      industrySections.standards,
      enabledIds,
    );
    if (filteredIndustryStandards.length > 0) {
      industryBlockParts.push(filteredIndustryStandards.join('\n\n'));
    }
  }
  const industryBlock =
    industryBlockParts.join('\n\n') ||
    '- No additional industry-specific compliance overlays are configured.';

  const content = COMPLIANCE_BASE
    .replace('{{+ROLE_COMPLIANCE+}}', roleBlock)
    .replace('{{+INDUSTRY_COMPLIANCE+}}', industryBlock);

  return {
    sectionId: 'compliance',
    content,
  };
}

