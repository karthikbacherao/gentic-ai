export const askablePricingPageContent = {
  hero: {
    title: 'Know Your ROI Before You Pick a Plan',
    subtitle:
      'Model monthly savings in seconds. Askable automates up to 80% of repetitive support calls while preserving high-quality handoffs.',
    callVolume: { min: 500, max: 50000, default: 4500 },
    hourlyRate: { min: 15, max: 60, default: 28 },
    investmentBaseMonthly: 299,
  },
  pricing: {
    title: 'Usage-Based Pricing',
    subtitle: 'From 1¢ per minute. Transparent tiers built for SMEs and high-volume teams.',
    annualDiscountPct: 20,
    tiers: [
      {
        id: 'starter',
        name: 'Starter',
        tagline: 'For Inviduals and Startups.',
        baseMonthly: 0,
        perMinute: 0.02,
        features: ['10 free minutes', 'Website/PDF Ingestion', 'CRM Integration'],
        recommended: false,
      },
      {
        id: 'build',
        name: 'Build',
        tagline: 'The SME Standard.',
        baseMonthly: 299,
        perMinute: 0.02,
        features: ['Full feature access', 'Advanced Data Collection', '24/7 support'],
        recommended: true,
      },
      {
        id: 'scale',
        name: 'Scale',
        tagline: 'For High-Volume Brands.',
        baseMonthly: 499,
        perMinute: 0.01,
        features: ['Custom Workflows', 'Custom Guardrails', 'Dedicated Account Manager'],
        recommended: false,
      },
    ],
    avatarAddOn: {
      line: 'Want a face with the voice? Custom avatar for + $0.01/min',
      ctaLabel: 'Contact us',
      ctaHref: '/contact',
    },
  },
  matrix: {
    title: 'Feature Transparency Matrix',
    sections: [
      {
        name: 'Voice Quality',
        items: [
          { label: 'Sub-second latency', hint: 'Median response latency in normal workloads.' },
          { label: '45+ languages', hint: 'Out-of-the-boxDocument Champion (PDF ingestion) multilingual support.' },
          { label: 'Emotional Intelligence NLU', hint: 'Sentiment-aware response and escalation logic.' },
        ],
      },
      {
        name: 'Knowledge & Logic',
        items: [
          { label: 'Document Champion (PDF/URL ingestion)', hint: 'Ground responses on your docs and links.' },
          { label: 'CRM Integrations (Salesforce/HubSpot)', hint: 'Push call outcomes into your CRM.' },
          { label: 'Custom Guardrails', hint: 'Hard constraints, escalation rules, and compliance checks.' },
        ],
      },
      {
        name: 'Security',
        items: [
          { label: 'Secure Data Collection', hint: 'Protected PII/PCI handling patterns.' },
          { label: 'GDPR Compliance', hint: 'Data processing controls and governance support.' },
          { label: 'Private Infrastructure', hint: 'Isolated environments for enterprise-grade workloads.' },
        ],
      },
    ],
  },
  faq: {
    title: 'Pricing & Security FAQ',
    items: [
      {
        q: 'How is Askable priced?',
        a: 'Askable uses usage-based pricing from 1¢ per minute. Starter and Build are 2¢/min; Scale is 1¢/min, plus transparent base plans. Pricing supports progressive adoption with ROI modeling and plan-level feature visibility.',
      },
      {
        q: 'Is my business data used to train public models?',
        a: 'No. Dedicated infrastructure and strict data boundaries keep your business data private to your deployment.',
      },
      {
        q: "How do you ensure the AI doesn't make things up?",
        a: 'Askable uses knowledge-base grounding. If the answer is not in your approved docs, the agent escalates to a human.',
      },
      {
        q: 'How does human handoff work?',
        a: 'Seamlessly. The agent detects frustration/risk intents and performs a warm transfer with context and transcript.',
      },
      {
        q: 'Are you SOC-2 certified?',
        a: 'We are a security-first startup. Contact us for latest third-party audits and our compliance roadmap.',
      },
    ],
  },
  finalCta: {
    title: 'Stop Paying for Hold Music.',
    primaryLabel: 'Get Started with 10 Free Minutes',
    primaryHref: '/signup',
    salesLabel: 'Contact Sales',
    salesHref: '/demo',
  },
} as const;
