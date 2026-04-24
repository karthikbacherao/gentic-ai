export const askableHomepageV2Links = {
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
      receptionistAgent: '/agents/receptionist',
      leadQualificationAgent: '/agents/lead-qualification',
      meetingSchedulingAgent: '/agents/meeting-scheduling',
      siteVisitBookingAgent: '/agents/site-visit-booking',
      customerSupportAgent: '/agents/customer-support',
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
      changelog: 'https://www.gentic.in',
      security: 'https://www.gentic.in',
      roadmap: 'https://www.gentic.in',
      trust: 'https://www.gentic.in',
      developerHub: 'https://github.com/gentic-ai/askable-widget',
      openSource: 'https://github.com/gentic-ai/askable-widget',
      apiStatus: 'https://www.gentic.in',
    },
  },
  ctas: {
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
} as const;

