/**
 * Askable tenant dashboard navigation and copy (operator surfaces).
 */

export const askableDashboardNav = {
  sections: [
    {
      id: 'askable',
      label: 'Askable',
      items: [
        { id: 'overview', label: 'Overview', path: '/askable' },
        { id: 'agents', label: 'Agents', path: '/askable/agents' },
        { id: 'agent-create', label: 'Create Agent', path: '/askable/agent/create', subItem: true },
        { id: 'knowledge', label: 'Knowledge', path: '/askable/knowledge' },
        { id: 'workflows', label: 'Workflows', path: '/askable/workflows' },
        { id: 'schedules', label: 'Schedules', path: '/askable/schedules' },
        { id: 'playground', label: 'Playground', path: '/askable/playground' },
        { id: 'integrations', label: 'Integrations', path: '/askable/admin/integrations' },
        { id: 'skills', label: 'Agent Skills', path: '/askable/admin/skills' },
        { id: 'settings', label: 'Settings', path: '/askable/settings' },
      ],
    },
  ],
} as const;

export const askableTenantWorkspace = {
  defaultLabel: 'My Website',
  workspaceSubtitle: 'Tenant workspace',
  addWebsiteHint: 'Add a website to get started',
} as const;

export const askableLaunchWizard = {
  defaultCrawlMode: 'SITEMAP' as const,
  /** Keep onboarding crawls small for fast first-run UX; operators can re-crawl from Knowledge. */
  defaultMaxPages: 3,
  websiteCrawlDescription:
    'We will crawl your site via sitemap and index a few key pages first. You can crawl more from Knowledge later.',
  websiteProcessingNote: 'Indexing pages in the background…',
} as const;

export const askableKnowledgePage = {
  title: 'Knowledge',
  subtitle: 'Crawl websites, upload documents, and monitor ingestion jobs.',
  crawlModes: [
    { id: 'BASIC', label: 'Basic', maxPages: 25, description: 'Up to 25 pages' },
    { id: 'SITEMAP', label: 'Sitemap', maxPages: 500, description: 'Up to 500 pages via sitemap' },
    { id: 'FULL_SITE', label: 'Full site', maxPages: null, description: 'Full crawl (use with care)' },
  ],
} as const;

export const askableWorkflowsPage = {
  title: 'Workflows',
  subtitle: 'Author tenant workflows in Markdown, compile, validate, and run via Workflow Manager.',
  compileSuccessMessage:
    'Workflow source validated successfully. You can register it when ready.',
  defaultSource: `# Tenant workflow

## Trigger
When a new lead is captured on the website.

## Steps
1. Summarize the conversation.
2. Notify the sales team via email.
`,
} as const;

export const askableSchedulesPage = {
  title: 'Schedules',
  subtitle:
    'Durable workflow schedules created by operators or voice agents. Runs are executed via Workflow Manager with deduplication.',
  emptyState: 'No schedules yet. Create one from a voice conversation or register a cron workflow trigger.',
} as const;

export const askableAgentWizard = {
  title: 'Create Agent',
  subtitle: 'Configure role, industry, channel, and knowledge. We explain how each setting is used — internal prompts are never shown.',
  steps: [
    'Role',
    'Industry & category',
    'Channel',
    'Persona & compliance',
    'Knowledge & review',
  ],
  brandNamePlaceholder: 'e.g. Fabindia, Muthoot FinCorp',
  agentTermsNotice: `This agent will speak on behalf of your brand using the persona, tone, and language settings you configure. It may collect conversation data—including voice transcripts, contact details you choose to capture, and session metadata—to improve responses, route handoffs to your team, and meet compliance obligations.

When deployed on your website or phone lines, visitors should be informed that they are interacting with an AI assistant. Conversation data is processed in line with Askable's privacy practices and your organization's data-handling policies. You are responsible for ensuring public use of this agent complies with applicable laws, industry regulations, and your own terms of service.`,
} as const;
