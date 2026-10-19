import { AGENT_DISCOVERY_PATHS, ASKABLE_ORIGIN } from './constants';

export const ASKABLE_MCP_PROTOCOL_VERSION = '2025-11-25';

export function getAskableMcpManifest() {
  return {
    mcp_version: ASKABLE_MCP_PROTOCOL_VERSION,
    name: 'Askable by Gentic AI',
    description:
      'Discover Askable product info, developer resources, and Gentic Platform API endpoints for voice AI agents.',
    documentation_url: `${ASKABLE_ORIGIN}${AGENT_DISCOVERY_PATHS.developersMcp}`,
    endpoints: [
      {
        url: `${ASKABLE_ORIGIN}${AGENT_DISCOVERY_PATHS.mcpEndpoint}`,
        transport: 'streamable-http',
        capabilities: ['tools', 'resources'],
        auth: {
          type: 'none',
          description: 'Public discovery tools do not require auth. Platform API tools require gpt_* bearer tokens when enabled.',
        },
      },
    ],
  };
}

export function getAskableMcpServerCard() {
  return {
    $schema: 'https://static.modelcontextprotocol.io/schemas/mcp-server-card/v1.json',
    version: '1.0',
    protocolVersion: ASKABLE_MCP_PROTOCOL_VERSION,
    serverInfo: {
      name: 'askable-gentic-ai',
      title: 'Askable by Gentic AI MCP',
      version: '1.0.0',
    },
    description:
      'First-party Askable MCP server for product discovery, developer resource lookup, and Gentic Platform API orientation.',
    iconUrl: `${ASKABLE_ORIGIN}/favicon.svg`,
    documentationUrl: `${ASKABLE_ORIGIN}${AGENT_DISCOVERY_PATHS.developersMcp}`,
    transport: {
      type: 'streamable-http',
      endpoint: AGENT_DISCOVERY_PATHS.mcpEndpoint,
    },
    capabilities: {
      tools: { listChanged: false },
      resources: { subscribe: false, listChanged: false },
    },
    authentication: {
      required: false,
      schemes: ['none', 'bearer'],
    },
    instructions:
      'Use get_askable_product_info and list_askable_developer_resources for public discovery. Prefer llms.txt and OpenAPI for canonical URLs.',
    packages: [
      {
        registry: 'npm',
        name: '@askable-ui/mcp',
      },
    ],
  };
}

export const ASKABLE_MCP_TOOLS = [
  {
    name: 'get_askable_product_info',
    description: 'Return a short summary of Askable by Gentic AI product positioning and canonical URLs.',
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: 'list_askable_developer_resources',
    description: 'List Askable developer docs, OpenAPI, auth, webhooks, and MCP discovery URLs.',
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: 'get_askable_openapi_url',
    description: 'Return the canonical OpenAPI specification URL for the Askable / Gentic Platform API.',
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
  },
] as const;

export function getAskableMcpToolResult(name: string): unknown {
  switch (name) {
    case 'get_askable_product_info':
      return {
        name: 'Askable by Gentic AI',
        category: 'Voice AI Platform',
        summary:
          'Askable helps businesses launch website and telephony AI voice agents for sales, support, lead qualification, and multilingual conversations. Usage-based pricing from 1¢ per minute (Starter and Build 2¢/min; Scale 1¢/min).',
        homepage: ASKABLE_ORIGIN,
        llmsTxt: `${ASKABLE_ORIGIN}${AGENT_DISCOVERY_PATHS.llmsTxt}`,
        pricing: `${ASKABLE_ORIGIN}/pricing`,
        contact: `${ASKABLE_ORIGIN}/contact`,
      };
    case 'list_askable_developer_resources':
      return {
        developers: `${ASKABLE_ORIGIN}${AGENT_DISCOVERY_PATHS.developers}`,
        api: `${ASKABLE_ORIGIN}${AGENT_DISCOVERY_PATHS.developersApi}`,
        auth: `${ASKABLE_ORIGIN}${AGENT_DISCOVERY_PATHS.developersAuth}`,
        webhooks: `${ASKABLE_ORIGIN}${AGENT_DISCOVERY_PATHS.developersWebhooks}`,
        mcp: `${ASKABLE_ORIGIN}${AGENT_DISCOVERY_PATHS.developersMcp}`,
        openapi: `${ASKABLE_ORIGIN}${AGENT_DISCOVERY_PATHS.openapiJson}`,
        wellKnownMcp: `${ASKABLE_ORIGIN}${AGENT_DISCOVERY_PATHS.wellKnownMcp}`,
        mcpEndpoint: `${ASKABLE_ORIGIN}${AGENT_DISCOVERY_PATHS.mcpEndpoint}`,
        npm: '@askable-ui/mcp',
      };
    case 'get_askable_openapi_url':
      return {
        openapiUrl: `${ASKABLE_ORIGIN}${AGENT_DISCOVERY_PATHS.openapiJson}`,
        apiBase: `${ASKABLE_ORIGIN}/api/platform`,
      };
    default:
      return null;
  }
}

export function mcpDiscoveryHeaders(): HeadersInit {
  return {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'public, max-age=3600',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, MCP-Protocol-Version, Mcp-Session-Id',
  };
}
