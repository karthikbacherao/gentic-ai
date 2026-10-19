export const ASKABLE_ORIGIN = 'https://askable.gentic.in';

export const ASKABLE_CONTACT = {
  email: 'karthik.bacherao@gentic.in',
  phoneIn: '+91 80 47362840',
  phoneUs: '+1 213 423 5583',
  organizationName: 'Askable by Gentic AI',
  legalName: 'Gentic AI',
  address: {
    streetAddress: '91springboard',
    addressLocality: 'Bengaluru',
    addressRegion: 'Karnataka',
    postalCode: '560048',
    addressCountry: 'IN',
  },
} as const;

export const AGENT_DISCOVERY_PATHS = {
  llmsTxt: '/llms.txt',
  llmsFullTxt: '/llms-full.txt',
  sitemap: '/sitemap.xml',
  developers: '/developers',
  developersApi: '/developers/api',
  developersAuth: '/developers/auth',
  developersWebhooks: '/developers/webhooks',
  developersMcp: '/developers/mcp',
  developersGenticPlatformApi: '/developers/gentic-platform-api',
  genticAlias: '/gentic',
  genticDevelopersAlias: '/gentic/developers',
  openapiJson: '/openapi.json',
  wellKnownMcp: '/.well-known/mcp',
  wellKnownMcpServerCard: '/.well-known/mcp/server-card.json',
  mcpEndpoint: '/mcp',
} as const;
