/**
 * Gentic Dashboard navigation, auth copy, and form id conventions (operator surfaces).
 */

import { GENTIC_TENANT_ID } from '@/lib/gentic/constants';

export const genticDashboardNav = {
  sections: [
    {
      id: 'gentic',
      label: 'Gentic',
      items: [
        { id: 'overview', label: 'Overview', path: '/' },
        { id: 'agents', label: 'Agents', path: '/agents' },
        { id: 'agent-create', label: 'Create Agent', path: '/agents/create', subItem: true },
        { id: 'knowledge', label: 'Knowledge', path: '/knowledge' },
        { id: 'workflows', label: 'Workflows', path: '/workflows' },
        { id: 'schedules', label: 'Schedules', path: '/schedules' },
        { id: 'playground', label: 'Playground', path: '/playground' },
        { id: 'integrations', label: 'Integrations', path: '/integrations' },
        { id: 'skills', label: 'Agent Skills', path: '/skills' },
        { id: 'settings', label: 'Settings', path: '/settings' },
      ],
    },
  ],
} as const;

export const genticTenantWorkspace = {
  tenantId: GENTIC_TENANT_ID,
  label: 'Gentic',
  workspaceSubtitle: 'Platform operator workspace',
} as const;

/** Stable DOM ids for auth forms (autofill, a11y, E2E). */
export const genticAuthFormIds = {
  form: 'gentic-auth-form',
  name: 'gentic-signup-name',
  email: 'gentic-login-email',
  password: 'gentic-login-password',
  submit: 'gentic-auth-submit',
  error: 'gentic-auth-error',
  toggleMode: 'gentic-auth-toggle-mode',
} as const;

/** Stable ids for operator forms (GD-14b / GD-14f). */
export const genticFormIds = {
  playgroundChatInput: 'gentic-playground-chat-input',
} as const;

export const genticAuthFormCopy = {
  signInTitle: 'Sign in',
  signUpTitle: 'Create account',
  signInSubtitle: 'Sign in to the Gentic operator console.',
  signUpSubtitle: 'Create your Gentic operator account.',
  submitSignIn: 'Sign in',
  submitSignUp: 'Create account',
  toggleToSignUp: 'Sign up',
  toggleToSignIn: 'Sign in',
  togglePromptSignIn: "Don't have an account? ",
  togglePromptSignUp: 'Already have an account? ',
  authFailedMessage: 'Authentication failed. Please check your credentials.',
  networkErrorMessage: 'Network error. Please try again.',
} as const;

export const genticAuthPage = {
  productName: 'Gentic Dashboard',
  headline: 'Welcome to Gentic Dashboard',
  tagline: 'Operate agents, knowledge, and workflows for the Gentic platform',
  postLoginPath: '/',
  onboardingSteps: [
    'Create knowledge collections and ingest sources',
    'Configure agents with collections, sources, and skills',
    'Author workflows and monitor platform operations',
  ],
  ...genticAuthFormCopy,
} as const;

export const genticOverviewPage = {
  title: 'Overview',
  subtitle: 'Gentic platform operator home',
} as const;

export const genticSchedulesPage = {
  title: 'Schedules',
  subtitle:
    'Durable workflow schedules for your tenant. Runs execute via Workflow Manager with deduplication.',
  emptyState:
    'No schedules yet. Create one from the playground voice tools or register a cron workflow trigger.',
} as const;

export const genticSkillsPage = {
  title: 'Agent Skills',
  subtitle: 'Browse the skills catalog and bind capabilities to agents.',
} as const;

export const genticAgentDetailPage = {
  title: 'Agent',
  subtitle: 'Manage profile, knowledge collections, source bindings, skills, and activity.',
} as const;

export const genticSettingsPage = {
  title: 'Settings',
  subtitle: 'Manage operator defaults, appearance, and team access for your Gentic workspace.',
  categories: [
    {
      id: 'general',
      title: 'General & defaults',
      description: 'Dashboard theme, sizing, model defaults, and chat options',
      path: '/settings/general',
    },
    {
      id: 'team',
      title: 'Team',
      description: 'Invite teammates and manage roles on your workspace tenant',
      path: '/settings/team',
    },
    {
      id: 'branding',
      title: 'Branding',
      description: 'Logo, colors, and customer-facing appearance',
      path: '/settings/branding',
    },
    {
      id: 'notifications',
      title: 'Notifications',
      description: 'Email and in-app notification preferences',
      path: '/settings/notifications',
    },
    {
      id: 'api',
      title: 'API keys',
      description: 'Manage API keys and webhooks',
      path: '/settings/api',
    },
  ],
} as const;

export const genticGeneralSettingsPage = {
  title: 'General settings',
  subtitle: 'Configure dashboard appearance, model defaults, and chat behavior for your workspace.',
} as const;

export const genticTeamSettingsPage = {
  title: 'Team',
  subtitle: 'Invite teammates to your Gentic workspace. Members share your gentic-{userId} tenant via AskbUserRole.',
  inviteHelp: 'Invited users receive access to this workspace when they sign in with the listed email.',
} as const;

export const genticBrandingSettingsPage = {
  title: 'Branding',
  subtitle: 'Customer-facing widget theme, colors, and custom CSS stored in AskbSettings.',
} as const;

export const genticNotificationsSettingsPage = {
  title: 'Notifications',
  subtitle: 'Chat and widget notification preferences for your workspace.',
} as const;

export const genticApiSettingsPage = {
  title: 'API keys',
  subtitle: 'Create and revoke API keys for programmatic access to Gentic admin APIs.',
} as const;

export const genticAccountSettingsPage = {
  title: 'Account',
  subtitle: 'Your operator profile on the Gentic dashboard.',
} as const;

export const genticKnowledgeConnectorsPage = {
  title: 'Data connectors',
  subtitle: 'Integration connections that can back knowledge sources and agent tools.',
} as const;

export const genticIntegrationsPage = {
  title: 'Integrations',
  subtitle:
    'Connect CRM, marketing, ticketing, and API vendors with validate-on-save keys and integration profiles.',
  syncStatesTitle: 'Sync cursors',
  syncStatesSubtitle:
    'Per-operation sync state from IntegrationSyncState — last success, cursor, and errors for incremental pulls.',
} as const;

export const genticKnowledgeQueryTracesPanel = {
  title: 'Query trace debug',
  subtitle:
    'Recent AskbKnowledgeQueryTrace rows for this tenant — latency, result counts, and read-policy flags.',
  loadingLabel: 'Loading query traces…',
  emptyState: 'No knowledge query traces yet. Traces appear when agents or tools query indexed collections.',
} as const;

export const genticArchivedDemoRoutes = {
  title: '{tree} is archived',
  body:
    'This demo route tree uses legacy WA* / local db helpers. Use the operator console at root URLs with Gentic admin APIs instead.',
  links: [
    { label: 'Overview', href: '/' },
    { label: 'Agents', href: '/agents' },
    { label: 'Knowledge', href: '/knowledge' },
    { label: 'Integrations', href: '/integrations' },
  ],
} as const;

export const genticPlaygroundPage = {
  title: 'Playground',
  subtitle: 'Preview and test agents from your tenant before deploying to production surfaces.',
  defaultDescription: 'Gentic operator agent preview.',
  emptyAgents: 'Create an agent first, then return here to preview it.',
  selectAgent: 'Select an agent to start a live chat session.',
  chatEmptyState: 'Send a message to test this agent with Gemini using its saved configuration.',
  chatNote:
    'Text chat uses the agent configuration and Gemini. Voice and widget testing remain on the Askable playground when deployed.',
  widgetEmbedNote: 'For full voice / widget session controls, use the Askable playground:',
} as const;

export const genticWorkflowsPage = {
  title: 'Workflows',
  subtitle: 'Author platform workflows in Markdown, compile, validate, and run via Workflow Manager.',
  compileSuccessMessage:
    'Workflow source validated successfully. You can register it when ready.',
  defaultSource: `# Gentic workflow

## Trigger
When an operator requests a scheduled report.

## Steps
1. Gather metrics from the last 24 hours.
2. Summarize findings for the platform team.
`,
} as const;

export const genticWorkflowBuilderPage = {
  title: 'Workflow builder',
  subtitle:
    'Author workflows in Markdown, compile to a read-only graph preview, then register and run via Workflow Manager.',
  stepDetailEmpty: 'Select a step in the graph to inspect compiled metadata.',
} as const;

export const genticWorkflowApiTriggersPage = {
  title: 'API triggers & schedules',
  subtitle:
    'Cron and one-shot schedules that start tenant workflows. Manage durable triggers backed by Workflow Manager.',
  schedulesLinkLabel: 'Open full schedules view',
} as const;

export const genticWorkflowEscalationPage = {
  title: 'Human escalation',
  subtitle:
    'Monitor workflow instances awaiting human approval and review HITL transition history.',
  emptyState: 'No instances awaiting human input. Escalations appear when a workflow hits a human_approval step.',
} as const;

export const genticWorkflowLogicPage = {
  title: 'Workflow logic monitor',
  subtitle: 'Inspect running and recent workflow instances with step transition timelines.',
  emptyState: 'No workflow instances yet. Start a run from the Workflows hub or a schedule.',
} as const;

export const genticAnalyticsPage = {
  title: 'Analytics & Reports',
  subtitle: 'Monitor agent activity, widget engagement, and platform usage from live tenant data.',
  categories: [
    {
      id: 'performance',
      title: 'Performance',
      description: 'Agent activity logs and session events',
      path: '/analytics/performance',
    },
    {
      id: 'leads',
      title: 'Widget engagement',
      description: 'Widget loads, sessions, and conversion-style events',
      path: '/analytics/leads',
    },
    {
      id: 'reports',
      title: 'Reports',
      description: 'Cross-surface summary for your workspace',
      path: '/analytics/reports',
    },
  ],
} as const;

export const genticSecurityPage = {
  title: 'Security & Compliance',
  subtitle: 'Audit trails, PII redaction stats, and access controls for your Gentic workspace.',
  categories: [
    {
      id: 'audit',
      title: 'Audit logs',
      description: 'Federated activity, integration, and scheduler events',
      path: '/security/audit',
    },
    {
      id: 'pii',
      title: 'PII redaction',
      description: 'Ingest transform and de-identification statistics',
      path: '/security/pii',
    },
    {
      id: 'rbac',
      title: 'Access control',
      description: 'Team roles on your gentic-{userId} tenant',
      path: '/security/rbac',
    },
    {
      id: 'encryption',
      title: 'Encryption',
      description: 'Platform encryption posture and key management',
      path: '/security/encryption',
    },
  ],
  encryptionNote:
    'Data at rest and in transit is encrypted by the Gentic platform infrastructure. Tenant-specific key management is managed by platform operations.',
} as const;

export const genticBillingPage = {
  title: 'Billing & Usage',
  subtitle: 'Task-level token usage and cost from TaskBilling for your workspace.',
  categories: [
    { id: 'usage', title: 'Usage', description: 'Token and cost totals', path: '/billing/usage' },
    { id: 'history', title: 'History', description: 'Recent billable task runs', path: '/billing/history' },
    { id: 'plans', title: 'Plans', description: 'Subscription tiers (contact sales)', path: '/billing/plans' },
  ],
  plansNote: 'Subscription plans are provisioned by Gentic sales. Usage below reflects metered task billing.',
} as const;

export const genticSupportPage = {
  title: 'Support & Documentation',
  subtitle: 'Help resources for operating the Gentic platform console.',
  categories: [
    { id: 'help', title: 'Help center', description: 'Common operator tasks', path: '/support/help' },
    { id: 'api-docs', title: 'API docs', description: 'Gentic admin API overview', path: '/support/api-docs' },
    { id: 'contact', title: 'Contact', description: 'Reach platform support', path: '/support/contact' },
    { id: 'training', title: 'Training', description: 'Onboarding guides', path: '/support/training' },
  ],
  helpTopics: [
    'Create agents and bind knowledge collections',
    'Ingest websites and documents into collections',
    'Author workflows and configure schedules',
    'Connect integrations and validate API keys',
    'Invite teammates via Settings → Team',
  ],
  apiDocSections: [
    { title: 'Agents', path: '/api/gentic/admin/agents' },
    { title: 'Knowledge', path: '/api/gentic/admin/knowledge/collections' },
    { title: 'Workflows', path: '/api/gentic/admin/workflows' },
    { title: 'Integrations', path: '/api/gentic/admin/integrations/connections' },
    { title: 'Settings', path: '/api/gentic/admin/settings' },
    { title: 'Observability', path: '/api/gentic/admin/observability/summary' },
  ],
  contactEmail: 'support@gentic.in',
  trainingLinks: [
    { label: 'Gentic Dashboard build plan', href: '/docs/Gentic-Dashboard-Build-Plan.md' },
    { label: 'Askable platform architecture', href: 'https://github.com' },
  ],
} as const;

export const genticAgentCreateTemplates = [
  {
    id: 'template-support',
    name: 'Customer Support Agent',
    description: 'Answer FAQs and troubleshoot issues using your knowledge collections.',
    category: 'support',
    icon: '🎧',
    features: ['Knowledge retrieval', 'Escalation hooks'],
    estimatedSetupTime: '10 min',
    useCases: ['Support', 'Help desk'],
    type: 'support',
    status: 'draft',
    configuration: { description: 'Customer support agent' },
    knowledgeSourceIds: [] as string[],
    workflowIds: [] as string[],
  },
  {
    id: 'template-qna',
    name: 'Q&A Agent',
    description: 'Lightweight question-answering over indexed website and document content.',
    category: 'qna',
    icon: '💬',
    features: ['Collection bindings', 'Follow-up prompts'],
    estimatedSetupTime: '5 min',
    useCases: ['Website assistant', 'Docs search'],
    type: 'qna',
    status: 'draft',
    configuration: { description: 'Q&A agent' },
    knowledgeSourceIds: [] as string[],
    workflowIds: [] as string[],
  },
] as const;

export const genticCompliancePage = {
  title: 'Compliance',
  subtitle: 'Workspace compliance posture from ingest redaction stats and audit activity.',
  note: 'Detailed policy configuration is managed at the platform layer. Use Security → PII and Audit for operator drill-down.',
  categories: [
    {
      id: 'pii',
      title: 'PII redaction',
      description: 'Ingest de-identification statistics',
      path: '/security/pii',
    },
    {
      id: 'audit',
      title: 'Audit trail',
      description: 'Federated operator audit feed',
      path: '/security/audit',
    },
    {
      id: 'meetings',
      title: 'Meeting compliance',
      description: 'Deferred — meeting notes workflows ship in a later platform release',
      path: '/compliance/meetings',
    },
  ],
} as const;

export const genticComplianceMeetingsPage = {
  title: 'Meeting compliance',
  subtitle: 'Meeting notes and compliance review workflows for your workspace.',
  deferredMessage:
    'Meeting compliance workflows are not available in Gentic Dashboard yet. Use Security → Audit and PII for current operator controls.',
  deferredDetail:
    'This page is intentionally deferred per the build plan (GD-10f). Platform meeting-ingest compliance will ship in a future release.',
} as const;
