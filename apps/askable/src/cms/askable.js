module.exports = {
  app: 'askable',
  demoLanding: {
    hero: {
      headline: 'AI Voice Agents That Understand Your Business',
      subheadline:
        'Askable deploys intelligent voice AI on your website in minutes. Engage visitors 24/7, answer in their language, qualify leads, and convert conversations into customers—without scripted bots.',
      ctaPrimary: 'Request a Demo',
      ctaSecondary: 'See how it works',
      benefits: [
        'Deploy in minutes, no complex integrations',
        'Trained on your content—products, policies, FAQs',
        'Multilingual: English, Hindi, and 8+ Indian languages',
        'Works on web and phone for consistent experience',
      ],
    },
    industries: [
      {
        id: 'bfsi',
        title: 'BFSI',
        subtitle: 'Banking, Financial Services & Insurance',
        description:
          'Deliver compliance-aware support, instant account and product information, and secure guidance. Reduce call center load and improve first-call resolution with an AI that knows your policies.',
        features: [
          'Compliance-aware responses',
          'Secure financial guidance',
          '24/7 customer support',
          'Reduced operational costs',
        ],
        href: '/industries/bfsi',
      },
      {
        id: 'ecommerce',
        title: 'E-commerce',
        subtitle: 'Online Retail & Marketplaces',
        description:
          'Turn browsers into buyers with product Q&A, order tracking, and personalized recommendations. Recover abandoned carts and support in multiple languages across your catalog.',
        features: [
          'Product Q&A & recommendations',
          'Order tracking support',
          'Cart abandonment recovery',
          'Multilingual shopping',
        ],
        href: '/industries/ecommerce',
      },
      {
        id: 'travel',
        title: 'Travel & Tourism',
        subtitle: 'Hospitality & Travel Services',
        description:
          'Handle bookings, itineraries, and destination questions in real time. Offer instant support in your guests’ language and keep them informed with live updates.',
        features: [
          'Booking assistance',
          'Travel recommendations',
          'Multilingual support',
          'Real-time updates',
        ],
        href: '/industries/travel',
      },
      {
        id: 'realestate',
        title: 'Real Estate',
        subtitle: 'Property & Real Estate Services',
        description:
          'Qualify leads, share property details, and schedule site visits from the first conversation. Turn website traffic into qualified prospects with AI that knows your inventory.',
        features: [
          'Lead qualification',
          'Property information',
          'Viewing scheduling',
          'Market insights',
        ],
        href: '/industries/realestate',
      },
    ],
    agentsVsBots: {
      title: 'Why AI Agents Beat Traditional Bots',
      subtitle:
        'Scripted chatbots follow flows. Askable agents understand context, your content, and intent—so every conversation feels human and gets results.',
      agents: [
        {
          title: 'Understands your business',
          description:
            'Trained on your docs, products, and policies—not fixed scripts.',
        },
        {
          title: 'Natural conversation',
          description:
            'Handles follow-ups, clarifications, and edge cases like a human.',
        },
        {
          title: 'Voice + text',
          description: 'Same intelligence on your website and on the phone.',
        },
        {
          title: 'Learns and improves',
          description:
            'Stays up to date as you add content; no manual flow updates.',
        },
      ],
      bots: [
        {
          title: 'Rigid scripts',
          description:
            'Only answers what’s in the flowchart; fails on new questions.',
        },
        {
          title: 'Repetitive flows',
          description:
            'Forces users through menus; poor experience when intent doesn’t match.',
        },
        {
          title: 'Text-only',
          description:
            'Separate voice solutions add cost and inconsistency.',
        },
        {
          title: 'High maintenance',
          description:
            'Every new question or product means updating flows.',
        },
      ],
    },
    cta: {
      headline: 'See Askable in Action',
      subheadline:
        'Get a personalized demo and see how voice AI can transform your customer experience and lead conversion.',
      formTitle: 'Request a Demo',
      formSubtext:
        'We’ll reach out within one business day to schedule your demo.',
      benefits: [
        'Free setup consultation',
        'Custom use-case walkthrough',
        'No commitment required',
      ],
    },
  },
  onboardingAgent: {
    hero: {
      headline: 'Voice-Led Onboarding That Feels Human',
      subheadline:
        'Let Askable guide every new customer through a personalised, conversational onboarding flow—capturing the right details with voice, not forms.',
      ctaPrimary: 'Try the onboarding demo',
      ctaSecondary: 'See industries & use cases',
      benefits: [
        'Turn static onboarding forms into guided conversations',
        'Capture richer context about goals, preferences, and constraints',
        'Reduce drop-offs with short, natural voice questions',
        'Pipe structured onboarding data into your CRM or workflows',
      ],
    },
    industries: {
      title: 'Onboarding agents across industries',
      subtitle:
        'Askable’s voice-led onboarding can qualify, educate, and activate customers in the first conversation—no matter your vertical.',
      items: [
        {
          id: 'bfsi',
          title: 'BFSI',
          subtitle: 'Wealth, lending, and insurance onboarding',
          description:
            'Guide new customers through KYC, risk profiling, and product selection with voice-led flows that stay policy-aware.',
          features: [
            'Risk profile discovery',
            'Goal-based investment onboarding',
            'Pre-qualification for loans and cards',
            'Policy explanation and consent capture',
          ],
          href: '/industries/bfsi',
        },
        {
          id: 'ecommerce',
          title: 'E-commerce',
          subtitle: 'High-intent shopper onboarding',
          description:
            'Understand purchase intent, use cases, and constraints in minutes to personalise recommendations from day one.',
          features: [
            'Purchase intent discovery',
            'Use-case and budget capture',
            'Preference-based product onboarding',
            'Frictionless account setup',
          ],
          href: '/industries/ecommerce',
        },
        {
          id: 'travel',
          title: 'Travel & Tourism',
          subtitle: 'Trip and membership onboarding',
          description:
            'Collect trip preferences, constraints, and traveller profiles via voice to propose the right packages instantly.',
          features: [
            'Trip preference intake',
            'Visa and document readiness',
            'Membership tier onboarding',
            'Pre-trip guidance and upsells',
          ],
          href: '/industries/travel',
        },
        {
          id: 'realestate',
          title: 'Real Estate',
          subtitle: 'Buyer and tenant onboarding',
          description:
            'Qualify buyers and tenants with voice-led questions about budget, timelines, and preferences before handoff.',
          features: [
            'Buyer and tenant qualification',
            'Budget and timeline capture',
            'Property preference discovery',
            'Warm handoff to sales teams',
          ],
          href: '/industries/realestate',
        },
      ],
    },
    demo: {
      title: 'Real-time onboarding demo',
      subtitle:
        'Talk to the onboarding agent on the left and see the exact questions it uses to turn a cold visitor into an activated customer.',
      helperText:
        'As you speak, Askable fills a structured onboarding form behind the scenes—so your team and systems receive clean, actionable data.',
      questions: [
        'What brings you to us today, and what are you hoping to achieve in the next 3–6 months?',
        'Which product or solution are you most interested in exploring first?',
        'How are you handling this problem today, and what’s limiting your current approach?',
        'Who will be the primary users or teams using our product day to day?',
        'Roughly how many customers, leads, or transactions do you handle in a typical month?',
        'What tools or systems do you already use that we should integrate with?',
        'Are there any security, compliance, or approval requirements we should be aware of?',
        'What does a successful onboarding look like for you in the first 30 days?',
        'Who else on your team should be involved in the onboarding process?',
        'When are you hoping to go live if everything looks like a good fit?',
      ],
    },
  },
  menu: [
    { label: 'Overview', href: '/askable' },
    { label: 'Knowledge Sources', href: '/askable/knowledge' },
    { label: 'Create Agent', href: '/askable/agent/create' },
    { label: 'Settings', href: '/askable/settings' },
  ],
  chat: {
    theme: 'modern',
    enableVoice: true,
    showVideos: true,
    showFollowUps: true,
    colors: {
      primary: '#1976d2',
      secondary: '#9c27b0',
    },
  },
  settings: {
    model: 'gpt-4o-mini',
    chatPage: {
      voiceEnabled: true,
      showVideos: true,
      showFollowups: true,
      theme: 'dashboard',
      customCss: '',
    },
  },
  widget: {
    defaultTheme: 'aurora',
    agentDefaults: {
      id: 'askable-demo-agent',
      title: 'Askable Voice Agent',
      greeting:
        "You're now connected with the visitor. Start by introducing yourself and explain how Askable can help their business.",
      initialPrompt:
        "You're now connected with the user. Start by introducing yourself and explain how Askable's voice AI can help them engage visitors 24/7.",
    },
    floatingButton: {
      label: 'Ask Askable',
      ariaLabel: 'Open Askable voice assistant',
      position: 'right',
      icon: 'wave',
    },
    themes: {
      aurora: {
        id: 'aurora',
        name: 'Aurora Night',
        surface: '#050816',
        panel: '#0c1224',
        accent: '#0ea5e9',
        text: '#f0f4ff',
        overlay: 'rgba(5, 8, 22, 0.70)',
        button: '#0ea5e9',
      },
      daylight: {
        id: 'daylight',
        name: 'Daylight',
        surface: '#f8fafc',
        panel: '#ffffff',
        accent: '#2563eb',
        text: '#0f172a',
        overlay: 'rgba(15, 23, 42, 0.65)',
        button: '#2563eb',
      },
      dusk: {
        id: 'dusk',
        name: 'Dusk',
        surface: '#1f1b2e',
        panel: '#2b2342',
        accent: '#c084fc',
        text: '#fef9ff',
        overlay: 'rgba(15, 15, 20, 0.75)',
        button: '#c084fc',
      },
    },
  },
};

