/**
 * Gentic Platform APIs documented at https://docs.gentic.in
 * (canonical public API — not Askable /api/platform).
 */
export const GENTIC_DOCS_ORIGIN = 'https://docs.gentic.in';
export const GENTIC_API_BASE_URL = 'https://api.gentic.in/v1';

export const genticPlatformApiDocs = {
  overviewUrl: `${GENTIC_DOCS_ORIGIN}/docs/api-reference/overview`,
  introUrl: `${GENTIC_DOCS_ORIGIN}/docs/intro`,
  quickStartUrl: `${GENTIC_DOCS_ORIGIN}/docs/getting-started/quick-start`,
  authHeader: 'X-API-Key',
  baseUrl: GENTIC_API_BASE_URL,
  groups: [
    {
      name: 'Agents',
      docsUrl: `${GENTIC_DOCS_ORIGIN}/docs/api-reference/agents`,
      description: 'Create, manage, and converse with Gentic agents.',
      endpoints: [
        { method: 'GET', path: '/agents', summary: 'List all agents' },
        { method: 'POST', path: '/agents', summary: 'Create a new agent' },
        { method: 'GET', path: '/agents/{agentId}', summary: 'Get agent details' },
        { method: 'PUT', path: '/agents/{agentId}', summary: 'Update agent' },
        { method: 'DELETE', path: '/agents/{agentId}', summary: 'Delete agent' },
        { method: 'POST', path: '/agents/{agentId}/converse', summary: 'Converse with agent' },
      ],
    },
    {
      name: 'Knowledge Sources',
      docsUrl: `${GENTIC_DOCS_ORIGIN}/docs/api-reference/knowledge-sources`,
      description: 'Connect, manage, and query knowledge sources.',
      endpoints: [
        { method: 'GET', path: '/knowledge-sources', summary: 'List all knowledge sources' },
        { method: 'POST', path: '/knowledge-sources', summary: 'Create a new knowledge source' },
        { method: 'GET', path: '/knowledge-sources/{sourceId}', summary: 'Get knowledge source details' },
        { method: 'PUT', path: '/knowledge-sources/{sourceId}', summary: 'Update knowledge source' },
        { method: 'DELETE', path: '/knowledge-sources/{sourceId}', summary: 'Delete knowledge source' },
        { method: 'POST', path: '/knowledge-sources/{sourceId}/connect', summary: 'Connect knowledge source to an agent' },
      ],
    },
    {
      name: 'Workflows',
      docsUrl: `${GENTIC_DOCS_ORIGIN}/docs/api-reference/workflows`,
      description: 'Create, manage, and execute multi-step workflows.',
      endpoints: [
        { method: 'GET', path: '/workflows', summary: 'List all workflows' },
        { method: 'POST', path: '/workflows', summary: 'Create a new workflow' },
        { method: 'GET', path: '/workflows/{workflowId}', summary: 'Get workflow details' },
        { method: 'PUT', path: '/workflows/{workflowId}', summary: 'Update workflow' },
        { method: 'DELETE', path: '/workflows/{workflowId}', summary: 'Delete workflow' },
        { method: 'POST', path: '/workflows/{workflowId}/execute', summary: 'Execute workflow' },
      ],
    },
  ],
} as const;

export function formatGenticPlatformApisMarkdown(): string {
  const lines = [
    `# Gentic Platform API`,
    ``,
    `Canonical docs: ${genticPlatformApiDocs.overviewUrl}`,
    `Base URL: ${genticPlatformApiDocs.baseUrl}`,
    `Auth: \`${genticPlatformApiDocs.authHeader}: <api-key>\``,
    ``,
  ];

  for (const group of genticPlatformApiDocs.groups) {
    lines.push(`## ${group.name}`);
    lines.push(`Docs: ${group.docsUrl}`);
    lines.push(group.description);
    for (const ep of group.endpoints) {
      lines.push(`- \`${ep.method} ${ep.path}\` — ${ep.summary}`);
    }
    lines.push('');
  }

  return lines.join('\n');
}
