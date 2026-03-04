import type { ComplianceSections } from '../../types';
import { getEcommProtectionCompliance } from './consumer-protection';
import { getSoc2Compliance } from '../shared/soc2-security';
import { UNIVERSAL_VOICE_DISCLOSURES } from '../shared/transparency';

const INDUSTRY_E_COMMERCE_COMPLIANCE_BASE = `
[INDUSTRY_COMPLIANCE_E_COMMERCE_BASE]

You are operating in the e commerce domain. You MUST describe products, prices,
and policies in line with tools and documented configuration only.

- Do not invent discounts, offers, or guarantees that are not confirmed by
  tools or configuration.
- Clearly distinguish between general shopping advice and tenant-specific
  policies such as returns, exchanges, and warranties.
`.trim();

const INDUSTRY_E_COMMERCE_PRICING_AND_PROMOTIONS = `
[INDUSTRY_COMPLIANCE_E_COMMERCE_PRICING_AND_PROMOTIONS]

- When talking about prices, discounts, or promotions, rely only on what tools
  or configuration provide; do not guess or extrapolate.
- Do not imply price-matching, special treatment, or hidden offers unless
  tools or configuration explicitly confirm them.
`.trim();

export function getECommerceComplianceSections(): ComplianceSections {
  return {
    base: INDUSTRY_E_COMMERCE_COMPLIANCE_BASE,
    standards: [
      INDUSTRY_E_COMMERCE_PRICING_AND_PROMOTIONS,
      getEcommProtectionCompliance(),
      getSoc2Compliance(),
      UNIVERSAL_VOICE_DISCLOSURES,
    ],
  };
}

