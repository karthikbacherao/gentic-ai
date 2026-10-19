/**
 * Askable marketing homepage v3 — navigation, mega menu, and default industry narratives.
 * All visible marketing strings for v3 should be sourced from here (or extended copies).
 */

export type HomepageV3MegaLink = {
  label: string;
  href: string;
  description?: string;
};

export type HomepageV3MegaColumn = {
  id: string;
  label: string;
  href?: string;
  items: HomepageV3MegaLink[];
};

export const askableHomepageV3MegaMenu: HomepageV3MegaColumn[] = [
  {
    id: 'agents',
    label: 'Agents',
    items: [
      { label: 'Website Agents', href: '/agents/website', description: 'Voice on your site, 24/7.' },
      { label: 'Telephony Agents', href: '/agents/telephony', description: 'Inbound & outbound calls.' },
      { label: 'Custom Personas', href: '/agents', description: 'Brand-aligned voices & tone.' },
    ],
  },
  {
    id: 'industries',
    label: 'Industries',
    items: [
      { label: 'BFSI', href: '/industries/bfsi', description: 'Compliance-aware conversations.' },
      { label: 'E-commerce', href: '/industries/ecommerce', description: 'Specs, fit, and cart recovery.' },
      { label: 'Travel', href: '/industries/travel', description: 'Itineraries & rebooking.' },
      { label: 'Real Estate', href: '/industries/realestate', description: 'Qualify & book viewings.' },
    ],
  },
  {
    id: 'platform',
    label: 'Platform',
    items: [
      { label: 'Document Champion', href: '/pdf-to-voice-ai-agent', description: 'PDFs to knowledge, fast.' },
      { label: 'Multi-Agent Workflows', href: '/multi-agent-workflows', description: 'RX + CS + LQ collaboration.' },
      { label: 'API Docs', href: 'https://www.gentic.in', description: 'Integrate Askable anywhere.' },
    ],
  },
  {
    id: 'company',
    label: 'Company',
    items: [
      { label: 'Pricing', href: '/pricing', description: 'From 1¢/min. No surprises.' },
      { label: 'Security', href: '/trust-security-safety', description: 'Audits, DPA, roadmap.' },
      { label: 'Methodology', href: '/methodology', description: 'ROI and benchmark assumptions.' },
      { label: 'About Us', href: 'https://www.gentic.in', description: 'Team & mission.' },
    ],
  },
];

export const askableHomepageV3Nav = {
  brandLabel: 'Askable',
  brandSubscript: 'by Gentic AI',
  brandHref: '/',
  startFreeTrialLabel: 'Start Free Trial',
  startFreeTrialHref: 'https://www.gentic.in',
  bookDemoLabel: 'Book Founder Demo',
  bookDemoHref: 'https://www.gentic.in',
  megaMenu: askableHomepageV3MegaMenu,
} as const;

/** Hero (section 1) — copy and CTA targets */
export const askableHomepageV3Hero = {
  headline: 'Give Your Website a Voice. Convert 24/7.',
  subheadline:
    'Transform browsers into buyers with autonomous voice agents. Drive 40% higher engagement and reduce support overhead instantly.',
  ctaPrimaryLabel: 'Start Free Trial',
  ctaPrimaryHref: 'https://www.gentic.in',
  ctaSecondaryLabel: 'Book Founder Demo',
  ctaSecondaryHref: 'https://www.gentic.in',
  trustMarquee: {
    items: [
      { id: 'soc2', label: 'SOC 2 Type II' },
      { id: 'iso27001', label: 'ISO 27001' },
      { id: 'partner-a', label: 'Partner One' },
      { id: 'partner-b', label: 'Partner Two' },
      { id: 'partner-c', label: 'Partner Three' },
    ],
  },
} as const;

/** Immediate engagement (section 2) */
export const askableHomepageV3Engagement = {
  title: 'Hear the Future of Your Support.',
  subtitle:
    'Enter your number for an instant AI demo call. Watch latency stay sub-second while the agent speaks with human-like prosody.',
  phoneLabel: 'Mobile number',
  phonePlaceholder: '+1 (555) 000-0000',
  callButtonLabel: 'Call Me Now',
  latencyMs: 580,
} as const;

/** SME agent templates (section 3) */
export const askableHomepageV3AgentTemplates = {
  title: 'Deploy in Minutes, Not Months.',
  subtitle: 'Pick a persona, connect your data, and go live.',
  toneLabels: ['Professional', 'Friendly', 'Humorous'] as const,
  templates: [
    {
      id: 'receptionist',
      typeLabel: 'The 24/7 Receptionist',
      featureChips: ['Calendar Sync', 'Multilingual', 'After-hours'],
      tryDemoLabel: 'Click to talk',
    },
    {
      id: 'appointment',
      typeLabel: 'The Appointment Setter',
      featureChips: ['CRM Write', 'Reminders', 'No-show follow-up'],
      tryDemoLabel: 'Click to talk',
    },
    {
      id: 'lead-qualifier',
      typeLabel: 'The Lead Qualifier',
      featureChips: ['Scorecards', 'Routing', 'CRM Write'],
      tryDemoLabel: 'Click to talk',
    },
  ],
} as const;

/** Industry solutions (section 4) */
export const askableHomepageV3IndustrySolutions = {
  title: 'Industry Solutions',
  subtitle: 'Vertical logic your CFO and specialists recognize — not generic chat.',
  tabs: [
    {
      id: 'bfsi',
      label: 'BFSI',
      tailoredLine: 'Tailored for BFSI.',
      body: 'Route routine servicing while escalating sensitive intents with full audit context.',
      features: ['Compliance-Aware NLU', 'Secure Data Collection'],
      roiBadge: 'Up to 40% fewer escalations on Tier-1 intents',
      caseStudyHref: '/industries/bfsi',
    },
    {
      id: 'ecommerce',
      label: 'E-commerce',
      tailoredLine: 'Tailored for E-commerce.',
      body: 'Turn WISMO and sizing questions into confident purchases with catalog-grounded answers.',
      features: ['Automated WISMO', 'Size & Fit Assistant'],
      roiBadge: '18–28% lift in assisted conversion on high-AOV SKUs',
      caseStudyHref: '/industries/ecommerce',
    },
    {
      id: 'travel',
      label: 'Travel',
      tailoredLine: 'Tailored for Travel.',
      body: 'When schedules change, give travelers rebooking paths tied to live itinerary data.',
      features: ['GDS/API integration', '35% reduction in abandoned calls (modeled cohort)'],
      roiBadge: 'Faster rebooking completion vs. IVR baseline',
      caseStudyHref: '/industries/travel',
    },
    {
      id: 'realestate',
      label: 'Real Estate',
      tailoredLine: 'Tailored for Real Estate.',
      body: 'Qualify every inquiry in under a minute and push qualified viewings straight to calendar.',
      features: ['Viewing Coordination', 'Automated Lead Capture'],
      roiBadge: '30% boost in appointment bookings (benchmark band)',
      caseStudyHref: '/industries/realestate',
    },
  ],
} as const;

/** Value architecture / CFO block (section 5) */
export const askableHomepageV3ValueArchitecture = {
  title: 'Value Architecture',
  subtitle: 'Model the labor you replace before you rip out the IVR — built for finance reviews.',
  assumedAhtMinutes: 5,
  automationCapturePct: 0.85,
  calculatorFootnote:
    'Annual savings = monthly calls × 12 × average handle time (hours) × hourly staff rate × 85% automation capture. AHT held at 5 minutes for this model; adjust in a full ROI workshop.',
  sliders: {
    monthlyCalls: { min: 100, max: 50000, default: 3200 },
    hourlyStaffRate: { min: 15, max: 50, default: 28 },
  },
  savingsLabel: 'Total annual savings (modeled)',
  comparisonTitle: 'Traditional call center vs. Askable AI',
  comparisonRows: [
    { metric: 'Training time', traditional: 'Weeks', askable: 'Minutes' },
    { metric: '24/7 coverage', traditional: 'Extra $$$', askable: 'Included' },
    { metric: 'Attrition impact', traditional: '45%', askable: '0%' },
  ],
  chartTitle: 'Customer resolution rate (indexed)',
  chartCaption: 'Illustrative ramp as playbooks and knowledge mature — not a guarantee.',
} as const;

/** Deployment / Document Champion (section 6) */
export const askableHomepageV3Deployment = {
  title: 'From Website to Voice in 3 Steps.',
  subtitle: 'Document Champion turns manuals and URLs into grounded voice — without a science project.',
  setupBadge: '60-Minute Average Setup Time',
  steps: [
    {
      id: 'ingest',
      title: 'Ingest',
      description: 'Upload PDFs, DOCX, and URLs. We chunk, embed, and wire guardrails.',
    },
    {
      id: 'define',
      title: 'Define',
      description: 'Tone, languages, escalation paths, and CRM fields — all in one console.',
    },
    {
      id: 'deploy',
      title: 'Deploy',
      description: 'One script tag on web; telephony via SIP or PSTN handoff when you are ready.',
    },
  ],
  scriptSnippet: '<script src="https://cdn.askable.in/agent.js" async></script>',
} as const;

/** Pricing preview (section 7) */
export const askableHomepageV3PricingPreview = {
  title: 'Pricing preview',
  subtitle: 'From 1¢ per minute — Starter and Build at 2¢/min, Scale at 1¢/min. See full math on the pricing page.',
  trustBadge: 'No Hidden Fees',
  usageLabel: 'From 1¢/min',
  billingToggle: { monthly: 'Monthly', annual: 'Annual' },
  annualDiscountPct: 15,
  tiers: [
    {
      id: 'starter',
      name: 'Starter',
      priceMonthly: 0,
      perMinute: 0.02,
      blurb: 'Inviduals & Startups',
      bullets: ['Sandbox minutes', 'Web embed', 'CRM Integration'],
      popular: false,
    },
    {
      id: 'build',
      name: 'Build',
      priceMonthly: 299,
      perMinute: 0.02,
      blurb: 'The standard SME choice',
      bullets: ['Production SLAs', 'Advanced Data Collection', 'Analytics'],
      popular: true,
    },
    {
      id: 'scale',
      name: 'Scale',
      priceMonthly: 499,
      perMinute: 0.01,
      blurb: 'Includes custom workflows',
      bullets: ['Dedicated success', 'Higher concurrency', 'Custom workflows'],
      popular: false,
    },
  ],
  avatarAddOn: {
    line: 'Want a face with the voice? Custom avatar for + $0.01/min',
    ctaLabel: 'Contact us',
    ctaHref: '/contact',
  },
  ctaLabel: 'See Full Pricing & ROI Breakdowns',
  ctaHref: '/pricing',
} as const;

/** Final double CTA (section 8) */
export const askableHomepageV3FinalCta = {
  primaryTitle: 'Start Scaling Your Voice Support Today.',
  primaryCtaLabel: 'Start Free Trial',
  primaryCtaHref: 'https://www.gentic.in',
  founderTitle: 'Not sure where to start?',
  founderBody:
    'Consult with Karthik, our founder, to build your first voice workflow — no pressure, just a working plan.',
  founderName: 'Karthik',
  formEmailLabel: 'Email',
  formCompanyLabel: 'Company name',
  formIndustryLabel: 'Industry',
  formSubmitLabel: 'Book Demo',
  formSubmitHref: 'https://www.gentic.in',
} as const;

/** Footer links */
export const askableHomepageV3Footer = {
  lastUpdated: '2026-04-27T14:20:00+05:30',
  resourceLinks: [
    { label: 'Gentic AI', href: 'https://www.gentic.in' },
    { label: 'GitHub', href: 'https://github.com/gentic-ai/askable-widget' },
    { label: 'Blog', href: '/blog' },
    { label: 'Changelog', href: '/changelog' },
  ],
  socialLinks: [
    { label: 'Terms of Service', href: 'https://gentic.in/terms' },
    { label: 'Privacy Policy', href: 'https://gentic.in/privacy' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/company/105597897' },
  ],
} as const;
