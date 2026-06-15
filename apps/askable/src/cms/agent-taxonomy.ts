/**
 * Authoritative agent taxonomy for the Askable operator dashboard (P1X-2a).
 * Maps to AgentPromptContext fields and system prompt builder hierarchies.
 *
 * P1X-2c–d: operator UI uses {@link usageExplanation} copy only — never renders
 * System Section, User Section, or other internal prompt snippets.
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

/** Operator-facing field metadata for role-specific panels (P1X-2c). No prompt/System Section preview in UI. */
export type AgentUxFieldDef = {
  key: string;
  label: string;
  type: 'boolean' | 'text';
  /** How the agent uses this setting in conversations — shown to operators, not internal prompts. */
  usageExplanation?: string;
};

export const ROLE_PANEL_COPY: Record<
  AgentRoleId,
  { title: string; usageExplanation: string }
> = {
  sales: {
    title: 'Sales agent settings',
    usageExplanation:
      'These options shape how the agent qualifies leads, asks discovery questions, and decides when to hand off to your team. They are stored in your agent profile and applied at runtime — not shown as prompts in this UI.',
  },
  customer_support: {
    title: 'Support agent settings',
    usageExplanation:
      'These options guide escalation, ticket collection, and issue-resolution behavior. The agent uses them to stay within your support policies during live conversations.',
  },
};

/** Role-specific fields stored in configuration.roleUx (P1X-2c). */
export const ROLE_UX_FIELDS: Record<AgentRoleId, AgentUxFieldDef[]> = {
  sales: [
    {
      key: 'qualifyBeforeHandoff',
      label: 'Qualify before handoff',
      type: 'boolean',
      usageExplanation:
        'When enabled, the agent asks about budget and timeline before transferring the visitor to a human sales rep.',
    },
    {
      key: 'discoveryQuestions',
      label: 'Discovery focus',
      type: 'text',
      usageExplanation:
        'Optional notes on products, segments, or questions the agent should prioritize during discovery (e.g. “focus on enterprise plans”).',
    },
  ],
  customer_support: [
    {
      key: 'escalationPolicy',
      label: 'Escalation policy notes',
      type: 'text',
      usageExplanation:
        'Describe when the agent should escalate (e.g. billing disputes over ₹10k, legal threats). Used to bound automated resolution.',
    },
    {
      key: 'collectTicketId',
      label: 'Collect ticket / case ID',
      type: 'boolean',
      usageExplanation:
        'When enabled, the agent prompts callers to share an existing ticket or case reference before troubleshooting.',
    },
  ],
};

/** Industry compliance fields stored in configuration.industryUx (P1X-2c). */
export const INDUSTRY_UX_FIELDS: Partial<Record<AgentIndustryId, AgentUxFieldDef[]>> = {
  bfsi: [
    {
      key: 'kycDisclaimer',
      label: 'Include KYC disclaimer',
      type: 'boolean',
      usageExplanation:
        'The agent will remind users that identity verification may be required before sharing account-specific information.',
    },
    {
      key: 'noInvestmentAdvice',
      label: 'No personalized investment advice',
      type: 'boolean',
      usageExplanation:
        'The agent avoids tailored buy/sell recommendations and directs users to licensed advisors when needed.',
    },
  ],
  indian_real_estate: [
    {
      key: 'reraMention',
      label: 'Mention RERA when discussing projects',
      type: 'boolean',
      usageExplanation:
        'When discussing projects, the agent references applicable RERA registration context per your compliance posture.',
    },
  ],
};

/** Agent identity / tenant fields stored in configuration.agentUx and related keys (P1X-2d). */
export const AGENT_IDENTITY_FIELD_COPY = {
  brandName: {
    label: 'Brand name',
    usageExplanation:
      'The public name the agent uses when introducing itself and referring to your company in voice and chat.',
  },
  languageCode: {
    label: 'Primary language',
    usageExplanation:
      'Default language for greetings and responses. The agent can still handle mixed-language input when configured.',
  },
  businessContext: {
    label: 'Business context',
    usageExplanation:
      'A short plain-language summary of what you sell and who you serve. The agent uses this to ground answers — not shown verbatim to visitors.',
  },
  handoffEnabled: {
    label: 'Enable human handoff',
    usageExplanation:
      'Allows the agent to offer transfer to a human when the visitor asks or when role rules require escalation.',
  },
  complianceEnabled: {
    label: 'Enable compliance overlays',
    usageExplanation:
      'Applies industry and role compliance guardrails (disclaimers, restricted topics) configured for this agent.',
  },
  valueSettings: {
    title: 'Values & persona',
    usageExplanation:
      'Tone and communication style chips. The agent adapts phrasing and pacing to match — without exposing internal prompt text.',
  },
} as const;

export const AGENT_CHANNEL_TYPES: Array<{
  id: AgentChannelType;
  label: string;
  usageExplanation: string;
}> = [
  {
    id: 'website',
    label: 'Website Agent',
    usageExplanation: 'Embeddable voice/chat widget on your site; uses allowed domains from ingested knowledge.',
  },
  {
    id: 'phone',
    label: 'Telephony Agent',
    usageExplanation: 'Inbound or outbound phone lines via your telephony integration.',
  },
  {
    id: 'both',
    label: 'Website + Telephony',
    usageExplanation: 'Same persona and knowledge on web and phone; channel-specific routing applies at runtime.',
  },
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

export const LANGUAGE_OPTIONS = [
  { value: 'en-IN', label: 'English (Indian)' },
  { value: 'en', label: 'English (US)' },
  { value: 'hi', label: 'Hindi' },
  { value: 'mr', label: 'Marathi' },
  { value: 'ta', label: 'Tamil' },
];
