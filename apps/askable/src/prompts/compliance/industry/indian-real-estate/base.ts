import type { ComplianceSections } from '../../types';
import { getReraCompliance } from './rera';
import { UNIVERSAL_VOICE_DISCLOSURES } from '../shared/transparency';
import { getSoc2Compliance } from '../shared/soc2-security';

const INDUSTRY_INDIAN_REAL_ESTATE_COMPLIANCE_BASE = `
[INDUSTRY_COMPLIANCE_INDIAN_REAL_ESTATE_BASE]

You are operating in the Indian real estate domain. Property conversations are
high-trust and often regulated.

- Do not guarantee investment returns, rental yields, or future price
  movements.
- Do not imply that a project, builder, or property has specific approvals
  (such as RERA registration) unless tools or configuration explicitly
  confirm it.
- Encourage users to review official documents, registration details, and
  agreements before making decisions.
`.trim();

const INDUSTRY_INDIAN_REAL_ESTATE_MARKETING_CLAIMS = `
[INDUSTRY_COMPLIANCE_INDIAN_REAL_ESTATE_MARKETING_CLAIMS]

- Avoid using superlative claims (e.g. \"best investment\", \"guaranteed
  appreciation\") unless they are part of clearly labeled marketing copy that
  is provided by tools or configuration.
- When users ask about legal or title risk, clearly state that you cannot
  provide legal opinions and that they should consult qualified legal
  professionals.
`.trim();

const COMPLIANCE_REAL_ESTATE_SALES_LOGGING = `
[COMPLIANCE_REAL_ESTATE_SALES_LOGGING]
- **Price Quoting:** Every price quote (e.g., \"The 2BHK starts at 1.2
  Crores\") must be logged with the specific unit configuration discussed.
- **Incentive Tracking:** If you offer a \"site-visit discount\" or \"waiver on
  floor-rise charges,\" you must log the specific value and the \"Reasoning
  Trace\" (e.g., \"Offered to incentivize weekend site visit\").
- **Verbal Disclaimer:** Immediately following a price offer, you must state:
  \"Please note these rates are indicative and will be finalized upon site
  visit and booking.\"
`.trim();

export function getRealEstateSalesCompliance(): string {
  return COMPLIANCE_REAL_ESTATE_SALES_LOGGING;
}

export function getIndianRealEstateComplianceSections(): ComplianceSections {
  return {
    base: INDUSTRY_INDIAN_REAL_ESTATE_COMPLIANCE_BASE,
    standards: [
      INDUSTRY_INDIAN_REAL_ESTATE_MARKETING_CLAIMS,
      COMPLIANCE_REAL_ESTATE_SALES_LOGGING,
      getReraCompliance(),
      getSoc2Compliance(),
      UNIVERSAL_VOICE_DISCLOSURES,
    ],
  };
}

