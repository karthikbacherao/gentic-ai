export const askableHomepageV2Links = {
  branding: {
    name: 'Askable',
    subscript: 'by Gentic AI',
    descriptor: 'Voice AI Platform',
  },
  phone: {
    askableSales: {
      india: '+918047362840',
      us: '+12134235583',
    },
  },
  navbar: {
    brandHref: '/',
    navLinks: {
      Pricing: '/pricing',
      Integrations: '/integrations',
      'Contact Us': '/contact',
    },
    ctas: {
      tryDemo: '/agent/askable-sales?auto-start=true',
      bookFounderDemo: '/book-founder-demo',
    },
    product: {
      exploreMoreAgents: '/agents',
      websiteAgents: '/agents/website',
      telephonyAgents: '/agents/telephony',
      receptionistAgent: '/agent/askable-receptionist',
      leadQualificationAgent: '/agent/askable-lead-qualification',
      meetingSchedulingAgent: '/agent/askable-meeting-scheduling',
      siteVisitBookingAgent: '/agent/askable-site-visit-booking',
      customerSupportAgent: '/agent/askable-customer-support',
    },
    solutions: {
      bfsi: '/industries/bfsi',
      ecommerce: '/industries/ecommerce',
      realEstate: '/industries/realestate',
      travel: '/industries/travel',
    },
    resources: {
      documentation: 'https://docs.gentic.in',
      apiReference: 'https://github.com/gentic-ai/askable-widget',
      guides: 'https://docs.gentic.in',
      blog: 'https://www.gentic.in/blog',
      changelog: '/changelog',
      multiAgentWorkflows: '/multi-agent-workflows',
      documentChampion: '/pdf-to-voice-ai-agent',
      security: '/trust-security-safety',
      roadmap: '/methodology',
      trust: '/trust-security-safety',
      developerHub: 'https://github.com/gentic-ai/askable-widget',
      openSource: 'https://github.com/gentic-ai/askable-widget',
      apiStatus: 'https://www.gentic.in',
    },
  },
  ctas: {
    hero: {
      tryAgentDemo: '/agent/askable-sales?auto-start=true',
      getInstantCallback: '/#instant-callback',
      bookFounderDemo: '/book-founder-demo',
    },
    homepage: {
      contactNextStep: '/api/waitlist',
      bookFounderDemo: '/book-founder-demo',
    },
    agentTemplates: {
      exploreMoreAgents: '/agents',
      clickToSpeak: '/agent/askable-sales?auto-start=true',
      dialPhoneFallback: '/agent/askable-sales?auto-start=true',
    },
  },
  trust: {
    title: 'Trust, Security and Safety are our top priorities',
    subtitle:
      'Askable by Gentic AI is built as a responsible voice AI platform for high-stakes workflows. We are startup-fast and roadmap-driven: contact us to review our security, privacy, and safety roadmap in detail.',
    priorities: [
      {
        label: 'Security',
        description: 'Secure-by-design architecture and controls for enterprise-grade voice and data flows.',
      },
      {
        label: 'Responsible AI',
        description: 'Human-in-the-loop guardrails, escalation patterns, and transparent behavior boundaries.',
      },
      {
        label: 'Privacy',
        description: 'Privacy-first handling of customer data with clear governance and roadmap commitments.',
      },
    ],
    ctaLabel: 'Contact us for roadmap details',
    ctaHref: '/contact',
  },
} as const;

