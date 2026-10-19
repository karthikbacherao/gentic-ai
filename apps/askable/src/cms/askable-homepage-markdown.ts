import { AGENT_DISCOVERY_PATHS, ASKABLE_ORIGIN } from '@/lib/agentic/constants';
import { formatGenticPlatformApisMarkdown } from '@/cms/gentic-platform-apis';

/**
 * Canonical markdown representation of the Askable homepage for Accept negotiation.
 * Keep this marketing-safe and aligned with public SSR HTML copy.
 */
export const askableHomepageMarkdown = `# Askable by Gentic AI — Voice AI Agents for Sales and Customer Support

Askable by Gentic AI is a voice AI platform for website and telephony conversations. Businesses use Askable to launch AI agents that automate customer support, qualify sales leads, schedule follow-ups, and run multilingual voice workflows across India and global markets.

## What Askable does
Askable helps teams deploy website voice agents and phone AI agents in minutes. Agents answer product and policy questions, capture lead details, apply qualification logic, escalate to humans with context, and connect conversation outcomes to CRM-oriented workflows. Deployment covers website widgets and telephony channels with governed handoff.

## Core capabilities
- Website AI voice agents for on-site engagement and conversion
- Telephony AI phone agents for inbound and outbound conversations
- Multilingual support, including major Indian languages
- Lead qualification, routing, and meeting scheduling flows
- Human handoff with conversation context (warm transfer patterns)
- Industry-ready workflows for BFSI, Real Estate, E-commerce, and Travel
- Security, Responsible AI, and Privacy as product priorities

## Who it is for
Askable is built for growth, support, and operations teams that need always-on voice coverage without losing control of escalation, compliance messaging, and measurable ROI. Typical buyers include BFSI, real estate, e-commerce, travel, and other high-intent service businesses.

## Pricing
Askable is usage-based from 1¢ per minute. Starter and Build are 2¢/min; Scale is 1¢/min, plus transparent monthly base plans. Model costs and ROI at ${ASKABLE_ORIGIN}/pricing.

## How to evaluate Askable
- Pricing and ROI: ${ASKABLE_ORIGIN}/pricing
- Contact and consultation: ${ASKABLE_ORIGIN}/contact
- Agents overview: ${ASKABLE_ORIGIN}/agents
- Website agents: ${ASKABLE_ORIGIN}/agents/website
- Telephony agents: ${ASKABLE_ORIGIN}/agents/telephony
- Developer resources: ${ASKABLE_ORIGIN}${AGENT_DISCOVERY_PATHS.developers}
- OpenAPI: ${ASKABLE_ORIGIN}${AGENT_DISCOVERY_PATHS.openapiJson}
- MCP discovery: ${ASKABLE_ORIGIN}${AGENT_DISCOVERY_PATHS.wellKnownMcp}
- LLM content map: ${ASKABLE_ORIGIN}${AGENT_DISCOVERY_PATHS.llmsTxt}

## Brand
- Product: Askable
- Company: Gentic AI
- Category: Voice AI Platform / Conversational AI for Sales and Support
`;

export function getMarkdownForPath(pathname: string): string | null {
  const normalized = pathname === '' ? '/' : pathname.replace(/\/$/, '') || '/';
  if (normalized === '/') return askableHomepageMarkdown;
  if (normalized === '/pricing') return getPricingMarkdown();

  const developerPages: Record<string, string> = {
  '/developers': getDevelopersIndexMarkdown(),
  '/developers/api': getDevelopersApiMarkdown(),
  '/developers/auth': getDevelopersAuthMarkdown(),
  '/developers/webhooks': getDevelopersWebhooksMarkdown(),
  '/developers/mcp': getDevelopersMcpMarkdown(),
  '/developers/gentic-platform-api': getGenticPlatformApiMarkdown(),
  '/gentic': getDevelopersIndexMarkdown(),
  '/gentic/developers': getDevelopersIndexMarkdown(),
};

  return developerPages[normalized] ?? null;
}

function getPricingMarkdown(): string {
  return `# Askable by Gentic AI — Pricing and ROI

Askable uses usage-based pricing from 1¢ per minute.

## Plans
- Starter: $0/mo + 2¢ per minute (10 free minutes, website/PDF ingestion, CRM integration)
- Build: $299/mo + 2¢ per minute (full feature access, advanced data collection, 24/7 support)
- Scale: $499/mo + 1¢ per minute (custom workflows, custom guardrails, dedicated account manager)
- Custom avatar add-on: + $0.01/min

Canonical page: ${ASKABLE_ORIGIN}/pricing
`;
}

function getDevelopersIndexMarkdown(): string {
  return `# Askable by Gentic AI — Developer Resources

Discover Askable developer surfaces and the Gentic Platform API documented at https://docs.gentic.in.

## Resources
- Gentic Platform API (docs.gentic.in): https://docs.gentic.in/docs/api-reference/overview
- Gentic Platform API summary: ${ASKABLE_ORIGIN}${AGENT_DISCOVERY_PATHS.developersApi}
- Gentic Platform API page: ${ASKABLE_ORIGIN}${AGENT_DISCOVERY_PATHS.developersGenticPlatformApi}
- Auth docs: ${ASKABLE_ORIGIN}${AGENT_DISCOVERY_PATHS.developersAuth}
- Webhooks: ${ASKABLE_ORIGIN}${AGENT_DISCOVERY_PATHS.developersWebhooks}
- MCP server: ${ASKABLE_ORIGIN}${AGENT_DISCOVERY_PATHS.developersMcp}
- MCP discovery: ${ASKABLE_ORIGIN}${AGENT_DISCOVERY_PATHS.wellKnownMcp}
- Gentic API base: https://api.gentic.in/v1
`;
}

function getDevelopersApiMarkdown(): string {
  return `# Gentic Platform API Docs

${formatGenticPlatformApisMarkdown()}

- Full developer index: ${ASKABLE_ORIGIN}${AGENT_DISCOVERY_PATHS.developers}
`;
}

function getDevelopersAuthMarkdown(): string {
  return `# Askable by Gentic AI — Authentication notes

## Gentic Platform API (docs.gentic.in)
Use \`X-API-Key: <api-key>\` against \`https://api.gentic.in/v1\` as documented at https://docs.gentic.in/docs/api-reference/overview.

## Askable product surfaces
Askable product/MCP discovery endpoints on askable.gentic.in do not replace the Gentic Platform API.

- Gentic API docs: ${ASKABLE_ORIGIN}${AGENT_DISCOVERY_PATHS.developersApi}
- Overview: https://docs.gentic.in/docs/api-reference/overview
`;
}

function getDevelopersWebhooksMarkdown(): string {
  return `# Askable by Gentic AI — Webhooks

Askable integrations can emit conversation and workflow outcomes to customer systems. For webhook subscription setup, signing secrets, and event catalogs, use the developer contact path.

- Developer index: ${ASKABLE_ORIGIN}${AGENT_DISCOVERY_PATHS.developers}
- Contact: ${ASKABLE_ORIGIN}/contact
- Gentic Platform API: https://docs.gentic.in/docs/api-reference/overview
`;
}

function getDevelopersMcpMarkdown(): string {
  return `# Askable by Gentic AI — MCP Server

Askable publishes Model Context Protocol discovery for agents.

- Live discovery: ${ASKABLE_ORIGIN}${AGENT_DISCOVERY_PATHS.wellKnownMcp}
- Server card: ${ASKABLE_ORIGIN}${AGENT_DISCOVERY_PATHS.wellKnownMcpServerCard}
- Streamable HTTP endpoint: ${ASKABLE_ORIGIN}${AGENT_DISCOVERY_PATHS.mcpEndpoint}
- npm package (first-party): \`@askable-ui/mcp\`
`;
}

function getGenticPlatformApiMarkdown(): string {
  return `# Gentic Platform API — Askable by Gentic AI

${formatGenticPlatformApisMarkdown()}

Search terms: Gentic API, Gentic agents API, Gentic knowledge sources API, Gentic workflows API, docs.gentic.in.
`;
}
