/**
 * Authoritative agent taxonomy for the Askable operator dashboard (P1X-2a).
 * Maps to AgentPromptContext fields and system prompt builder hierarchies.
 */

export type AgentRoleId = 'sales' | 'customer_support';

export type AgentChannelType = 'website' | 'phone' | 'both';

export type AgentIndustryId =
  | 'bfsi'
  | 'indian_real_estate'
  | 'e_commerce'
  | 'travel_and_tourism';

export const AGENT_ROLES: Array<{ id: AgentRoleId; label: string; description: string }> = [
  {
    id: 'sales',
    label: 'Sales',
    description: 'Lead qualification, product discovery, and conversion-focused conversations.',
  },
  {
    id: 'customer_support',
    label: 'Customer Support',
    description: 'Issue resolution, policy guidance, and empathetic assistance.',
  },
];

export const AGENT_CHANNEL_TYPES: Array<{ id: AgentChannelType; label: string }> = [
  { id: 'website', label: 'Website Agent' },
  { id: 'phone', label: 'Telephony Agent' },
  { id: 'both', label: 'Website + Telephony' },
];

export const AGENT_INDUSTRIES: Array<{ id: AgentIndustryId; label: string }> = [
  { id: 'bfsi', label: 'BFSI' },
  { id: 'indian_real_estate', label: 'Indian Real Estate' },
  { id: 'e_commerce', label: 'E-commerce' },
  { id: 'travel_and_tourism', label: 'Travel & Tourism' },
];

export const AGENT_CATEGORIES: Record<
  AgentIndustryId,
  Array<{ id: string; label: string }>
> = {
  bfsi: [
    { id: 'banking', label: 'Banking' },
    { id: 'financial_services', label: 'Financial Services' },
    { id: 'wealth_management', label: 'Wealth Management' },
    { id: 'insurance', label: 'Insurance' },
  ],
  indian_real_estate: [
    { id: 'residential', label: 'Residential' },
    { id: 'commercial_leasing', label: 'Commercial Leasing' },
    { id: 'property_management', label: 'Property Management' },
  ],
  e_commerce: [
    { id: 'fashion_and_apparel', label: 'Fashion & Apparel' },
    { id: 'high_value_electronics', label: 'High Value Electronics' },
    { id: 'd2c_and_speciality_goods', label: 'D2C & Speciality Goods' },
  ],
  travel_and_tourism: [
    { id: 'otas', label: 'OTAs' },
    { id: 'hospitality', label: 'Hospitality' },
    { id: 'airlines', label: 'Airlines' },
  ],
};

export const AGENT_VALUE_SETTINGS: Array<{ id: string; label: string }> = [
  { id: 'south_indian', label: 'South Indian' },
  { id: 'north_indian', label: 'North Indian' },
  { id: 'soft_spoken', label: 'Soft-spoken' },
  { id: 'high_professional_communication', label: 'High professional communication' },
  { id: 'casual_yet_result_oriented', label: 'Casual yet result-oriented' },
  { id: 'progress_oriented', label: 'Progress-oriented' },
  { id: 'goal_oriented', label: 'Goal-oriented' },
];

/** Role-specific UX fields stored in configuration.roleUx (P1X-2c). */
export const ROLE_UX_FIELDS: Record<
  AgentRoleId,
  Array<{ key: string; label: string; type: 'boolean' | 'text'; hint?: string }>
> = {
  sales: [
    {
      key: 'qualifyBeforeHandoff',
      label: 'Qualify before handoff',
      type: 'boolean',
      hint: 'Ask budget and timeline before transferring to a human.',
    },
    {
      key: 'discoveryQuestions',
      label: 'Discovery focus',
      type: 'text',
      hint: 'Optional notes for discovery phase.',
    },
  ],
  customer_support: [
    {
      key: 'escalationPolicy',
      label: 'Escalation policy notes',
      type: 'text',
      hint: 'When to escalate to a human agent.',
    },
    {
      key: 'collectTicketId',
      label: 'Collect ticket / case ID',
      type: 'boolean',
    },
  ],
};

/** Industry-specific compliance hints (P1X-2c). */
export const INDUSTRY_UX_FIELDS: Partial<
  Record<AgentIndustryId, Array<{ key: string; label: string; type: 'boolean' | 'text' }>>
> = {
  bfsi: [
    { key: 'kycDisclaimer', label: 'Include KYC disclaimer', type: 'boolean' },
    { key: 'noInvestmentAdvice', label: 'No personalized investment advice', type: 'boolean' },
  ],
  indian_real_estate: [
    { key: 'reraMention', label: 'Mention RERA when discussing projects', type: 'boolean' },
  ],
};

export const LANGUAGE_OPTIONS = [
  { value: 'en-IN', label: 'English (Indian)' },
  { value: 'en', label: 'English (US)' },
  { value: 'hi', label: 'Hindi' },
  { value: 'mr', label: 'Marathi' },
  { value: 'ta', label: 'Tamil' },
];
