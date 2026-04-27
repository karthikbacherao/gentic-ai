export const askableSeoLandingPages = {
  multiAgentWorkflows: {
    overline: 'Multi-Agent Workflows',
    title: 'Coordinate RX, CS, and LQ agents as one voice AI system',
    subtitle:
      'Askable by Gentic AI lets specialist agents collaborate across reception, customer support, and lead qualification with shared memory and governed handoffs.',
    workflowCards: [
      {
        title: 'Reception Agent (RX)',
        description:
          'Handles inbound calls, identifies intent quickly, and routes the conversation to the right specialist path.',
      },
      {
        title: 'Customer Support Agent (CS)',
        description:
          'Resolves policy, order, and service questions using grounded knowledge and escalates only edge cases.',
      },
      {
        title: 'Lead Qualification Agent (LQ)',
        description:
          'Collects buying signals, scores intent, and pushes qualified opportunities to CRM and sales queues.',
      },
    ],
    architectureTitle: 'How the collaboration works',
    architecturePoints: [
      'Shared context layer keeps customer identity and conversation state consistent.',
      'Policy guardrails define transfer thresholds, escalation rules, and compliance controls.',
      'Unified analytics tracks latency, resolution, conversion, and handoff quality across agents.',
    ],
    ctaLabel: 'Try Askable Sales Agent',
    ctaHref: '/agent/askable-sales?auto-start=true',
  },
  pdfToVoiceAgent: {
    overline: 'Document Champion',
    title: 'Turn PDFs and DOCX into a grounded voice AI agent',
    subtitle:
      'Upload your documents and launch a voice agent that answers with factual, source-aligned responses for support, sales, and onboarding.',
    stepsTitle: 'From document to live agent in 3 steps',
    steps: [
      {
        title: 'Ingest',
        description: 'Upload PDFs, DOCX files, and links. Askable normalizes and versions each source.',
      },
      {
        title: 'Chunk and Embed',
        description: 'Content is segmented into retrieval-ready chunks and indexed for low-latency grounding.',
      },
      {
        title: 'Govern and Deploy',
        description: 'Apply guardrails, define escalation policies, and deploy to web or telephony channels.',
      },
    ],
    valueTitle: 'Why teams use PDF to Voice AI Agent',
    valuePoints: [
      'Eliminate manual FAQ upkeep across multiple channels.',
      'Reduce repetitive support load with accurate policy-aware answers.',
      'Launch new document-driven workflows in hours, not weeks.',
    ],
    ctaLabel: 'Get Instant Callback',
    ctaHref: '/#instant-callback',
  },
  localization: {
    sectionsTitle: 'Built for Indian language voice journeys',
    sectionsSubtitle:
      'Askable by Gentic AI supports multilingual interactions for customer support, lead qualification, and sales conversations.',
    hindi: {
      localeLabel: 'Hindi',
      route: '/hi',
      heroTitle: 'Hindi Voice AI Agent for customer conversations',
      heroSubtitle:
        'Deliver natural Hindi conversations for support and sales with low-latency responses and business-ready guardrails.',
    },
    marathi: {
      localeLabel: 'Marathi',
      route: '/mr',
      heroTitle: 'Marathi Voice AI Agent for regional growth',
      heroSubtitle:
        'Engage customers in Marathi with culturally familiar voice interactions across calls, website, and follow-ups.',
    },
    tamil: {
      localeLabel: 'Tamil',
      route: '/ta',
      heroTitle: 'Tamil Voice AI Agent for support and revenue teams',
      heroSubtitle:
        'Scale inbound and outbound workflows in Tamil with factual answers, clear handoffs, and multilingual continuity.',
    },
    localeLinksLabel: 'Browse other language pages',
    ctaLabel: 'Try Agent Demo',
    ctaHref: '/agent/askable-sales?auto-start=true',
  },
} as const;

