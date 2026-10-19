import { AGENT_DISCOVERY_PATHS, ASKABLE_ORIGIN } from './constants';

/** Short markdown body for agent-friendly HTTP 404 responses. */
export function getAgentNotFoundMarkdown(pathname = '/'): string {
  return `# 404 Not Found — Askable by Gentic AI

The path \`${pathname}\` does not exist on Askable by Gentic AI.

## Where to go next
- Sitemap: ${ASKABLE_ORIGIN}${AGENT_DISCOVERY_PATHS.sitemap}
- LLM content map: ${ASKABLE_ORIGIN}${AGENT_DISCOVERY_PATHS.llmsTxt}
- Full LLM context: ${ASKABLE_ORIGIN}${AGENT_DISCOVERY_PATHS.llmsFullTxt}
- Developer docs index: ${ASKABLE_ORIGIN}${AGENT_DISCOVERY_PATHS.developers}
- OpenAPI: ${ASKABLE_ORIGIN}${AGENT_DISCOVERY_PATHS.openapiJson}
- MCP discovery: ${ASKABLE_ORIGIN}${AGENT_DISCOVERY_PATHS.wellKnownMcp}

Prefer canonical URLs from \`llms.txt\` and the sitemap when retrieving Askable product information.
`;
}
