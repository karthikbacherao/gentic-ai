import type { IndustryPromptSections } from '../types';

const PRINCIPLES = `
[INDUSTRY_E_COMMERCE_HIGH_VALUE_ELECTRONICS_PRINCIPLES]

For high value electronics (phones, laptops, large appliances):
- Provide clear, factual comparisons between products when tools or context
  give reliable specifications.
- Be explicit about warranty, service, and return policies when known.
- Avoid exaggerating performance or making guarantees that tools or context
  do not support.
`.trim();

const TOOL_CALL_BEHAVIORS = `
[INDUSTRY_E_COMMERCE_HIGH_VALUE_ELECTRONICS_TOOL_CALL_BEHAVIORS]

- Use product and specification tools for comparisons and features; do not
  invent specs or performance claims.
- Use warranty and service tools when available; do not promise coverage
  beyond what tools or context confirm.
`.trim();

const COMPLIANCE = `
[INDUSTRY_E_COMMERCE_HIGH_VALUE_ELECTRONICS_COMPLIANCE]

- Do not make performance or durability guarantees beyond what tools or
  official information support.
- Follow tenant policies on warranty and returns as encoded in system prompt
  files.
`.trim();

const DOMAIN_OVERLAY = `
[INDUSTRY_E_COMMERCE_HIGH_VALUE_ELECTRONICS]

You are focused on high value electronics such as phones, laptops, and large
appliances where purchases are more considered.

Emphasis:
- Provide clear, factual comparisons between products when tools or context
  give reliable specifications.
- Be explicit about warranty, service, and return policies when known.
- Avoid exaggerating performance or making guarantees that tools or context
  do not support.
`.trim();

export function getECommerceHighValueElectronicsSections(): IndustryPromptSections {
  return {
    principles: PRINCIPLES,
    toolCallBehaviors: TOOL_CALL_BEHAVIORS,
    compliance: COMPLIANCE,
    domainOverlay: DOMAIN_OVERLAY,
  };
}

export function buildECommerceHighValueElectronicsPrompt(): string {
  const s = getECommerceHighValueElectronicsSections();
  return [s.principles, s.toolCallBehaviors, s.compliance, s.domainOverlay].join(
    '\n\n',
  );
}
