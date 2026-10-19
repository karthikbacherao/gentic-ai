/**
 * Server-rendered homepage copy for AI crawlers (no JS required).
 * Rendered in the footer as subscript-style text; hero keeps the visual H1.
 */
export const askableHomepageSsrContent = {
  /** Used as the page-level H1 when rendered in noscript / primary SSR landmark. */
  h1: 'Askable by Gentic AI — AI Voice Agents for Sales and Customer Support',
  /** Former HeroV1 supporting paragraph — kept for agents/SSR in footer subscript. */
  heroSupportingParagraph:
    'Deploy website and telephony voice agents in minutes. Automate support, qualify leads, and run multilingual conversations with governed human handoff — the voice AI platform from Gentic AI.',
  lead:
    'Askable by Gentic AI is a voice AI platform that helps businesses launch website and telephony agents for sales, support, lead qualification, and multilingual customer conversations across India and global markets.',
  sections: [
    {
      heading: 'Website and telephony voice AI',
      body:
        'Askable deploys conversational voice agents on your website and phone lines so visitors and callers get immediate answers. Agents qualify leads, collect structured details, schedule follow-ups, and escalate to humans with context when a conversation needs a specialist. Teams keep governance over messaging, escalation rules, and industry-specific workflows while measuring conversion and support outcomes.',
      subsections: [
        {
          heading: 'Website AI agents',
          body:
            'Embed Askable on marketing and product pages to engage visitors in natural voice or multimodal conversations, answer FAQs from your knowledge base, and route high-intent leads to sales.',
        },
        {
          heading: 'Telephony AI phone agents',
          body:
            'Handle inbound and outbound calls with low-latency voice AI, warm transfer to humans, and CRM-aligned dispositions for support and sales teams.',
        },
      ],
    },
    {
      heading: 'Industry-ready conversation workflows',
      body:
        'Askable supports BFSI, real estate, e-commerce, and travel operations with industry-aware conversation patterns. Whether the goal is policy guidance, property visit scheduling, cart recovery, or itinerary support, Askable maps voice flows to measurable outcomes while preserving Responsible AI, privacy, and security expectations.',
      subsections: [
        {
          heading: 'Security, Responsible AI, and Privacy',
          body:
            'Askable by Gentic AI prioritizes governed escalation, audit-friendly conversation handling, and clear commercial evaluation paths through pricing, ROI tooling, and consultation.',
        },
      ],
    },
    {
      heading: 'Evaluate Askable and the Gentic Platform API',
      body:
        'Start with the pricing and ROI pages to model usage-based costs from 1¢ per minute (Starter and Build at 2¢/min, Scale at 1¢/min), review agent templates for website and telephony deployment, then book a consultation for integration and compliance questions. Developer resources for Askable and Gentic — OpenAPI, authentication docs, webhooks, and MCP discovery — are published for agent and engineering teams.',
      subsections: [
        {
          heading: 'Gentic developer resources',
          body:
            'Find Gentic Platform API docs, OpenAPI, auth, webhooks, and MCP at /developers, /openapi.json, and /.well-known/mcp on askable.gentic.in.',
        },
      ],
    },
  ],
} as const;
