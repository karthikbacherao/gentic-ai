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

