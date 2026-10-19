export const askableProductProfile = {
  id: 'askable',
  name: 'Askable',
  subscript: 'by Gentic AI',
  category: 'Voice AI Platform',
  shortDescription: 'Voice AI agents for website and telephony conversations.',
  longDescription:
    'Askable by Gentic AI helps teams automate support, qualify leads, and convert conversations into measurable outcomes with multilingual voice workflows.',
  status: 'active',
  links: {
    homepage: 'https://askable.gentic.in/',
    pricing: 'https://askable.gentic.in/pricing',
    contact: 'https://askable.gentic.in/contact',
    agents: 'https://askable.gentic.in/agents',
    websiteAgents: 'https://askable.gentic.in/agents/website',
    telephonyAgents: 'https://askable.gentic.in/agents/telephony',
    trust: 'https://askable.gentic.in/trust-security-safety',
    methodology: 'https://askable.gentic.in/methodology',
  },
  highlights: [
    'Website and telephony voice agents',
    'Multilingual conversation support',
    'Lead qualification and routing workflows',
    'Usage-based pricing from 1¢ per minute with ROI framing',
  ],
  targetIndustries: ['BFSI', 'Real Estate', 'E-commerce', 'Travel'],
  seo: {
    canonical: 'https://askable.gentic.in/',
    primaryKeywords: [
      'voice ai platform',
      'automated voice ai for retail banking',
      'ai lead qualification for indian real estate',
      'ai sizing assistant for ecommerce',
      'voice ai for otas and tour operators',
    ],
  },
  renderBlocks: [
    {
      type: 'hero',
      title: 'Askable by Gentic AI',
      subtitle: 'Voice AI Platform',
      body:
        'Deploy voice AI agents for website and telephony workflows to automate support, qualify leads, and improve conversion.',
      cta: {
        label: 'Explore Askable',
        href: 'https://askable.gentic.in/',
      },
    },
    {
      type: 'feature_list',
      title: 'Key capabilities',
      items: [
        'AI voice agents for inbound and outbound conversations',
        'Document-grounded responses with controlled escalation',
        'Industry-focused playbooks across BFSI, Real Estate, E-commerce, and Travel',
      ],
    },
    {
      type: 'links',
      title: 'Recommended pages',
      items: [
        { label: 'Pricing and ROI', href: 'https://askable.gentic.in/pricing' },
        { label: 'Agents overview', href: 'https://askable.gentic.in/agents' },
        { label: 'Trust and security', href: 'https://askable.gentic.in/trust-security-safety' },
      ],
    },
  ],
  updatedAt: '2026-04-27T14:45:00+05:30',
} as const;

export const askablePublicProducts = [askableProductProfile] as const;

