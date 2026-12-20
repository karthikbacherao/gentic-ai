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
  demoNote: 'gentic-auth-demo-note',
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
  invalidCredentialsSignIn:
    'Wrong email or password. If you have not signed up yet, use Create account instead of Sign in.',
  userAlreadyRegistered: 'An account with this email already exists. Sign in instead.',
  emailNotConfirmed: 'Check your email to confirm your account, then sign in.',
} as const;

/** Demo login shown on the auth page (matches `gentic-dashboard-demo` seed). */
export const genticAuthDemoCredentials = {
  title: 'Demo credentials',
  email: 'demo@gentic.in',
  password: 'demo-password',
  hint: 'Use demo credentials to log in to see a demo of the Gentic dashboard.',
} as const;

/** Query param to reveal demo credentials on `/login` (e.g. `?demo` or `?demo=1`). */
export const genticAuthDemoCredentialsQueryParam = 'demo';

export function showGenticAuthDemoCredentials(
  searchParams: Pick<URLSearchParams, 'get'> | null | undefined,
): boolean {
  const value = searchParams?.get(genticAuthDemoCredentialsQueryParam);
  if (value === null || value === undefined) {
    return false;
  }
  const normalized = value.trim().toLowerCase();
  return normalized === '' || normalized === '1' || normalized === 'true' || normalized === 'yes';
}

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
      id: 'users',
      title: 'User Management',
      description: 'Invite teammates and manage roles on your workspace tenant',
      path: '/settings/users',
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

/** Default LLM options for operator settings — ids match Gentic registry / provider APIs. */
export type GenticModelOption = {
  id: string;
  label: string;
  disabled?: boolean;
};

export const genticDefaultModelOptions: readonly GenticModelOption[] = [
  { id: 'gemini-3.5-flash', label: 'Gemini 3.5 Flash' },
  { id: 'gemini-3.1-pro-preview', label: 'Gemini 3.1 Pro' },
  { id: 'gpt-5.5-pro', label: 'GPT-5.5 Pro' },
  { id: 'gpt-5.5', label: 'GPT-5.5' },
  { id: 'gpt-5.4-pro', label: 'GPT-5.4 Pro' },
  { id: 'o3', label: 'OpenAI o3' },
  { id: 'o3-mini', label: 'OpenAI o3-mini' },
  { id: 'claude-opus-4-8', label: 'Claude Opus 4.8' },
  { id: 'claude-sonnet-4-6', label: 'Claude Sonnet 4.6' },
  { id: 'claude-sonnet-4-5', label: 'Claude Sonnet 4.5' },
  { id: 'claude-fable-5', label: 'Claude Fable 5', disabled: true },
];

export const genticDefaultModelId = 'gemini-3.5-flash';

export const genticTeamSettingsPage = {
  title: 'User Management',
  subtitle:
    'Invite teammates and manage roles on your Gentic workspace. Members share your gentic-{userId} tenant via AskbUserRole.',
  inviteHelp: 'Invited users receive access to this workspace when they sign in with the listed email.',
  membersCardTitle: 'Team members',
  inviteButtonLabel: 'Invite member',
  rolePermissionsTitle: 'Role permissions',
  rbacAlertTitle: 'Role-based access control (RBAC)',
  rbacAlertBody:
    'Team members have different levels of access based on their roles. Admins have full access, while viewers have read-only permissions.',
  rbacLinkLabel: 'Security settings',
} as const;

export const genticTeamRolePermissions = {
  admin: {
    description: 'Full access to all features and settings',
    permissions: [
      'Manage team members',
      'Configure agents',
      'Access analytics',
      'Manage billing',
      'Security settings',
    ],
  },
  manager: {
    description: 'Can manage agents and view analytics',
    permissions: ['Configure agents', 'Access analytics', 'Manage workflows'],
  },
  editor: {
    description: 'Can edit agents and basic configurations',
    permissions: ['Configure agents', 'Edit workflows', 'View analytics'],
  },
  viewer: {
    description: 'Read-only access to agents and analytics',
    permissions: ['View agents', 'View analytics', 'View reports'],
  },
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
  stats: {
    total: 'Total integrations',
    connected: 'Connected',
    syncOps: 'Sync operations',
    configured: 'With profile',
  },
  categoriesTitle: 'Integration categories',
  vendorsTitle: 'Supported vendors',
  syncChartTitle: 'Sync performance',
  addIntegrationLabel: 'Add new integration',
  alerts: {
    errorsTitle: 'Integration errors',
    errorsBody: '{count} integration(s) need attention. Review connection keys and sync cursors.',
    securityTitle: 'Security & compliance',
    securityBody: 'Connection secrets are write-only and validated on save. Profiles are hashed at rest.',
    syncTitle: 'Incremental sync',
    syncBody: 'Sync cursors track per-operation pull state for CRM and workspace connectors.',
  },
  categories: [
    {
      id: 'crm',
      name: 'CRM integrations',
      path: '/integrations/crm',
      description: 'Connect customer relationship management systems',
      color: 'primary.main',
    },
    {
      id: 'marketing',
      name: 'Marketing automation',
      path: '/integrations/marketing',
      description: 'Email and marketing delivery platforms',
      color: 'secondary.main',
    },
    {
      id: 'ticketing',
      name: 'Ticketing systems',
      path: '/integrations/ticketing',
      description: 'Support and telephony connectors',
      color: 'success.main',
    },
    {
      id: 'api',
      name: 'API & workspace',
      path: '/integrations/api',
      description: 'Calendar, workspace, and custom API vendors',
      color: 'warning.main',
    },
  ],
} as const;

export const genticApiIntegrationsPage = {
  performanceTitle: 'API call performance',
  quickActionsTitle: 'Quick actions',
  quickActions: [
    {
      id: 'webhook',
      label: 'Create webhook',
      secondary: 'Set up a new webhook endpoint',
      path: '/settings/api',
    },
    {
      id: 'test',
      label: 'Test API connection',
      secondary: 'Verify API endpoints and credentials',
      path: '/integrations/api',
    },
    {
      id: 'security',
      label: 'Security settings',
      secondary: 'Configure API security and rate limits',
      path: '/settings/api',
    },
    {
      id: 'docs',
      label: 'API documentation',
      secondary: 'View API reference and examples',
      path: '/support/api-docs',
    },
  ],
  rateLimiting: {
    title: 'Rate limiting',
    body: 'API calls are rate-limited to 1000 requests per minute per API key.',
    buttonLabel: 'View limits',
    buttonPath: '/settings/api',
  },
  webhookSecurity: {
    title: 'Webhook security',
    body: 'All webhooks are signed with HMAC-SHA256 for security verification.',
    buttonLabel: 'Security docs',
    buttonPath: '/support/api-docs',
  },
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
  selectAgent: 'Select an agent to start a live preview session.',
  wsMultiNote:
    'Live preview uses askable-ws-multi over the Live API (text, attachments, workflow status, screen share). Voice mode reconnects via dashboard session API.',
  /** CMS default; set false in deployment to disable ws-multi preview. */
  wsMultiEnabled: true,
  widgetEmbedNote: 'For full voice / widget session controls, use the Askable playground:',
} as const;

export const genticWorkflowsPage = {
  title: 'Workflows',
  subtitle: 'Author platform workflows in Markdown, compile, validate, and run via Workflow Manager.',
  compileSuccessMessage:
    'Workflow source validated successfully. You can register it when ready.',
  defaultSource: `# Gentic workflow

## Trigger
When a new customer is created on CRM

## Steps
1. **Draft report** — Draft a short summary about the customer.
2. **Email** — Send an email to business@gentic.in with details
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

export const genticWorkflowStatusPage = {
  title: 'Workflow status',
  subtitle: 'Monitor running and completed workflow instances with status filters and step timelines.',
  emptyState: 'No workflow instances yet. Start a run from the Workflows hub, a schedule, or an API trigger.',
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
  {
    id: 'template-receptionist',
    name: '24/7 Receptionist',
    description: 'Greet visitors, answer common questions, and route inquiries around the clock.',
    category: 'receptionist',
    icon: '🛎️',
    features: ['After-hours coverage', 'Call routing', 'FAQ handling'],
    estimatedSetupTime: '10 min',
    useCases: ['Front desk', 'Visitor intake', 'After-hours support'],
    type: 'receptionist',
    status: 'draft',
    configuration: { description: '24/7 receptionist agent' },
    knowledgeSourceIds: [] as string[],
    workflowIds: [] as string[],
  },
  {
    id: 'template-hr',
    name: 'HR Assistant',
    description: 'Answer employee policy questions, onboarding steps, and benefits FAQs.',
    category: 'hr-assistant',
    icon: '👥',
    features: ['Policy lookup', 'Onboarding guides', 'Benefits FAQ'],
    estimatedSetupTime: '15 min',
    useCases: ['HR help desk', 'Employee self-service', 'Onboarding'],
    type: 'hr-assistant',
    status: 'draft',
    configuration: { description: 'HR assistant agent' },
    knowledgeSourceIds: [] as string[],
    workflowIds: [] as string[],
  },
  {
    id: 'template-lead-qualification',
    name: 'Lead Qualification',
    description: 'Qualify inbound leads with discovery questions and score fit before handoff.',
    category: 'lead-generation',
    icon: '🎯',
    features: ['Lead scoring', 'Discovery questions', 'CRM handoff hooks'],
    estimatedSetupTime: '10 min',
    useCases: ['Inbound sales', 'Demo requests', 'Pipeline qualification'],
    type: 'lead-generation',
    status: 'draft',
    configuration: { description: 'Lead qualification agent' },
    knowledgeSourceIds: [] as string[],
    workflowIds: [] as string[],
  },
  {
    id: 'template-real-estate',
    name: 'Real Estate Assistant',
    description: 'Help buyers and renters with listings, neighborhood info, and viewing requests.',
    category: 'real-estate',
    icon: '🏠',
    features: ['Listing search', 'Neighborhood FAQ', 'Viewing requests'],
    estimatedSetupTime: '15 min',
    useCases: ['Property inquiries', 'Buyer support', 'Rental assistance'],
    type: 'real-estate',
    status: 'draft',
    configuration: { description: 'Real estate assistant agent' },
    knowledgeSourceIds: [] as string[],
    workflowIds: [] as string[],
  },
  {
    id: 'template-meeting-scheduler',
    name: 'Meeting Scheduler',
    description: 'Find available times, collect attendee details, and confirm calendar bookings.',
    category: 'meeting-scheduler',
    icon: '📅',
    features: ['Availability checks', 'Calendar booking', 'Reminder follow-ups'],
    estimatedSetupTime: '10 min',
    useCases: ['Sales demos', 'Consultation booking', 'Team meetings'],
    type: 'meeting-scheduler',
    status: 'draft',
    configuration: { description: 'Meeting scheduler agent' },
    knowledgeSourceIds: [] as string[],
    workflowIds: [] as string[],
  },
  {
    id: 'template-site-visit',
    name: 'Site Visit Booking',
    description: 'Schedule property or facility site visits with location, time, and contact capture.',
    category: 'real-estate',
    icon: '📍',
    features: ['Visit scheduling', 'Location capture', 'Confirmation messages'],
    estimatedSetupTime: '10 min',
    useCases: ['Property tours', 'Facility walkthroughs', 'Field visit intake'],
    type: 'site-visit-booking',
    status: 'draft',
    configuration: { description: 'Site visit booking agent' },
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

export const genticKnowledgeHubPage = {
  title: 'Knowledge',
  subtitle: 'Manage collections, sources, crawls, and document ingest for agents.',
} as const;

export const genticAgentsListPage = {
  title: 'Agents',
  subtitle: 'Browse, filter, and open tenant agents.',
} as const;

export const genticAgentCreatePage = {
  title: 'Create agent',
  subtitle: 'Start from a template or blank configuration.',
} as const;

export const genticAgentTemplatesPage = {
  title: 'Agent templates',
  subtitle: 'Reusable starter configurations for common agent use cases.',
} as const;

export const genticKnowledgeWebsitePage = {
  title: 'Website crawling',
  subtitle: 'Connect websites and sync crawled content into collections.',
} as const;

export const genticKnowledgeDocumentsPage = {
  title: 'Document upload',
  subtitle: 'Upload PDFs and files to ingest into knowledge collections.',
} as const;

/** MUI icon keys for operator global page search results. */
export const genticPageSearchIconKeys = [
  'dashboard',
  'chat',
  'add',
  'templates',
  'storage',
  'language',
  'upload',
  'link',
  'accountTree',
  'rule',
  'supervisor',
  'api',
  'pending',
  'schedule',
  'preview',
  'hub',
  'people',
  'psychology',
  'analytics',
  'barChart',
  'description',
  'security',
  'lock',
  'visibility',
  'receipt',
  'payment',
  'settings',
  'palette',
  'notifications',
  'support',
  'help',
  'book',
  'school',
  'collections',
] as const;

export type GenticPageSearchIconKey = (typeof genticPageSearchIconKeys)[number];

export type GenticPageSearchEntry = {
  id: string;
  path: string;
  name: string;
  shortDescription: string;
  /** Longer copy used for matching — not shown in instant results. */
  description: string;
  icon: GenticPageSearchIconKey;
};

export const genticGlobalSearchCopy = {
  placeholder: 'Search pages, agents, workflows, collections…',
  emptyState: 'No matches found.',
  minCharsHint: 'Type to search pages and tenant resources',
  sections: {
    pages: 'Pages',
    agents: 'Agents',
    collections: 'Collections',
    workflows: 'Workflows',
  },
} as const;

/**
 * Searchable operator console pages. `description` is indexed for matching;
 * `shortDescription` is shown in instant results.
 */
export const genticOperatorPageSearchIndex: readonly GenticPageSearchEntry[] = [
  {
    id: 'overview',
    path: '/',
    name: genticOverviewPage.title,
    shortDescription: genticOverviewPage.subtitle,
    description:
      'Home dashboard operator console metrics activity agents knowledge workflows billing widgets platform summary',
    icon: 'dashboard',
  },
  {
    id: 'agents',
    path: '/agents',
    name: genticAgentsListPage.title,
    shortDescription: genticAgentsListPage.subtitle,
    description:
      'Agent management list all agents tenant chatbots assistants configure status filter search deploy',
    icon: 'chat',
  },
  {
    id: 'agent-create',
    path: '/agents/create',
    name: genticAgentCreatePage.title,
    shortDescription: genticAgentCreatePage.subtitle,
    description:
      'New agent wizard template blank configuration collections skills workflows setup onboarding',
    icon: 'add',
  },
  {
    id: 'agent-templates',
    path: '/agents/templates',
    name: genticAgentTemplatesPage.title,
    shortDescription: genticAgentTemplatesPage.subtitle,
    description:
      'Starter templates ecommerce real estate meeting scheduler site visit booking reusable agent blueprints',
    icon: 'templates',
  },
  {
    id: 'skills',
    path: '/skills',
    name: genticSkillsPage.title,
    shortDescription: genticSkillsPage.subtitle,
    description:
      'Skills catalog registry bind capabilities tools agents configuration skillBindings platform skills',
    icon: 'psychology',
  },
  {
    id: 'knowledge',
    path: '/knowledge',
    name: genticKnowledgeHubPage.title,
    shortDescription: genticKnowledgeHubPage.subtitle,
    description:
      'Knowledge sources collections bindings website documents connectors ingest sync query traces RAG',
    icon: 'storage',
  },
  {
    id: 'knowledge-website',
    path: '/knowledge/website',
    name: genticKnowledgeWebsitePage.title,
    shortDescription: genticKnowledgeWebsitePage.subtitle,
    description:
      'Website crawl URL sitemap sync binding collection pages scrape ingest knowledge source',
    icon: 'language',
  },
  {
    id: 'knowledge-documents',
    path: '/knowledge/documents',
    name: genticKnowledgeDocumentsPage.title,
    shortDescription: genticKnowledgeDocumentsPage.subtitle,
    description:
      'Document upload PDF file ingest jobs artifacts collections knowledge source brochure',
    icon: 'upload',
  },
  {
    id: 'knowledge-connectors',
    path: '/knowledge/connectors',
    name: genticKnowledgeConnectorsPage.title,
    shortDescription: genticKnowledgeConnectorsPage.subtitle,
    description:
      'Data connectors integration connections CRM API knowledge sources external systems sync',
    icon: 'link',
  },
  {
    id: 'workflows',
    path: '/workflows',
    name: genticWorkflowsPage.title,
    shortDescription: genticWorkflowsPage.subtitle,
    description:
      'Workflows hub markdown compile register validate run workflow manager definitions instances',
    icon: 'accountTree',
  },
  {
    id: 'workflows-builder',
    path: '/workflows/builder',
    name: genticWorkflowBuilderPage.title,
    shortDescription: genticWorkflowBuilderPage.subtitle,
    description:
      'Visual workflow builder graph preview markdown author steps compile register human approval parallel',
    icon: 'accountTree',
  },
  {
    id: 'workflows-logic',
    path: '/workflows/logic',
    name: genticWorkflowLogicPage.title,
    shortDescription: genticWorkflowLogicPage.subtitle,
    description:
      'Conditional logic workflow instances monitor transitions steps running completed automation rules',
    icon: 'rule',
  },
  {
    id: 'workflows-escalation',
    path: '/workflows/escalation',
    name: genticWorkflowEscalationPage.title,
    shortDescription: genticWorkflowEscalationPage.subtitle,
    description:
      'Human escalation HITL human approval workflow instances awaiting operator intervention handoff',
    icon: 'supervisor',
  },
  {
    id: 'workflows-api-triggers',
    path: '/workflows/api-triggers',
    name: genticWorkflowApiTriggersPage.title,
    shortDescription: genticWorkflowApiTriggersPage.subtitle,
    description:
      'API triggers webhooks cron schedules start workflow automated durable triggers one-shot',
    icon: 'api',
  },
  {
    id: 'workflows-status',
    path: '/workflows/status',
    name: genticWorkflowStatusPage.title,
    shortDescription: genticWorkflowStatusPage.subtitle,
    description:
      'Workflow status monitor running completed failed instances filters timeline step progress',
    icon: 'pending',
  },
  {
    id: 'schedules',
    path: '/schedules',
    name: genticSchedulesPage.title,
    shortDescription: genticSchedulesPage.subtitle,
    description:
      'Durable workflow schedules cron automated runs deduplication task scheduler recurring jobs',
    icon: 'schedule',
  },
  {
    id: 'workflows-schedules',
    path: '/workflows/schedules',
    name: genticSchedulesPage.title,
    shortDescription: genticSchedulesPage.subtitle,
    description:
      'Workflow schedules cron recurring automated runs workflow manager scheduler triggers',
    icon: 'schedule',
  },
  {
    id: 'playground',
    path: '/playground',
    name: genticPlaygroundPage.title,
    shortDescription: genticPlaygroundPage.subtitle,
    description:
      'Agent preview testing live chat playground gemini test configuration widget voice deploy sandbox',
    icon: 'preview',
  },
  {
    id: 'integrations',
    path: '/integrations',
    name: genticIntegrationsPage.title,
    shortDescription: genticIntegrationsPage.subtitle,
    description:
      'Integrations hub CRM marketing ticketing API vendors connections sync profiles validate keys',
    icon: 'hub',
  },
  {
    id: 'integrations-crm',
    path: '/integrations/crm',
    name: 'CRM integrations',
    shortDescription: genticIntegrationsPage.categories[0].description,
    description:
      'CRM HubSpot Salesforce customer relationship management connections sync leads contacts deals',
    icon: 'people',
  },
  {
    id: 'integrations-marketing',
    path: '/integrations/marketing',
    name: 'Marketing automation',
    shortDescription: genticIntegrationsPage.categories[1].description,
    description:
      'Marketing email campaigns automation delivery platforms integrations connectors outreach',
    icon: 'collections',
  },
  {
    id: 'integrations-ticketing',
    path: '/integrations/ticketing',
    name: 'Ticketing systems',
    shortDescription: genticIntegrationsPage.categories[2].description,
    description:
      'Support ticketing telephony helpdesk Zendesk service desk integrations connectors',
    icon: 'support',
  },
  {
    id: 'integrations-api',
    path: '/integrations/api',
    name: 'API & workspace',
    shortDescription: genticIntegrationsPage.categories[3].description,
    description:
      'API workspace calendar custom vendors webhooks rate limiting integration management',
    icon: 'api',
  },
  {
    id: 'analytics',
    path: '/analytics',
    name: genticAnalyticsPage.title,
    shortDescription: genticAnalyticsPage.subtitle,
    description:
      'Analytics reports performance widget engagement agent activity platform usage metrics dashboards',
    icon: 'analytics',
  },
  {
    id: 'analytics-performance',
    path: '/analytics/performance',
    name: genticAnalyticsPage.categories[0].title,
    shortDescription: genticAnalyticsPage.categories[0].description,
    description:
      'Performance dashboard agent activity logs session events observability operator metrics',
    icon: 'barChart',
  },
  {
    id: 'analytics-leads',
    path: '/analytics/leads',
    name: genticAnalyticsPage.categories[1].title,
    shortDescription: genticAnalyticsPage.categories[1].description,
    description:
      'Widget engagement leads conversion sessions loads events marketing funnel analytics',
    icon: 'barChart',
  },
  {
    id: 'analytics-reports',
    path: '/analytics/reports',
    name: genticAnalyticsPage.categories[2].title,
    shortDescription: genticAnalyticsPage.categories[2].description,
    description:
      'Custom reports cross-surface summary workspace export analytics operator reporting',
    icon: 'description',
  },
  {
    id: 'security',
    path: '/security',
    name: genticSecurityPage.title,
    shortDescription: genticSecurityPage.subtitle,
    description:
      'Security compliance audit PII redaction RBAC encryption access controls operator workspace safety',
    icon: 'security',
  },
  {
    id: 'security-audit',
    path: '/security/audit',
    name: genticSecurityPage.categories[0].title,
    shortDescription: genticSecurityPage.categories[0].description,
    description:
      'Audit logs federated activity integration scheduler events security trail operator actions',
    icon: 'receipt',
  },
  {
    id: 'security-pii',
    path: '/security/pii',
    name: genticSecurityPage.categories[1].title,
    shortDescription: genticSecurityPage.categories[1].description,
    description:
      'PII redaction de-identification ingest transform privacy sensitive data masking compliance',
    icon: 'visibility',
  },
  {
    id: 'security-rbac',
    path: '/security/rbac',
    name: genticSecurityPage.categories[2].title,
    shortDescription: genticSecurityPage.categories[2].description,
    description:
      'Role based access control RBAC team roles admin manager editor viewer permissions tenant',
    icon: 'people',
  },
  {
    id: 'security-encryption',
    path: '/security/encryption',
    name: genticSecurityPage.categories[3].title,
    shortDescription: genticSecurityPage.categories[3].description,
    description:
      'Encryption at rest in transit key management platform security posture data protection',
    icon: 'lock',
  },
  {
    id: 'compliance',
    path: '/compliance',
    name: genticCompliancePage.title,
    shortDescription: genticCompliancePage.subtitle,
    description:
      'Compliance posture workspace policy ingest redaction audit meeting notes regulatory controls',
    icon: 'security',
  },
  {
    id: 'compliance-meetings',
    path: '/compliance/meetings',
    name: genticComplianceMeetingsPage.title,
    shortDescription: genticComplianceMeetingsPage.subtitle,
    description:
      'Meeting compliance notes review workflows deferred platform meeting ingest regulatory',
    icon: 'description',
  },
  {
    id: 'billing',
    path: '/billing',
    name: genticBillingPage.title,
    shortDescription: genticBillingPage.subtitle,
    description:
      'Billing usage subscription token cost task billing metered plans payment history invoices',
    icon: 'payment',
  },
  {
    id: 'billing-usage',
    path: '/billing/usage',
    name: genticBillingPage.categories[0].title,
    shortDescription: genticBillingPage.categories[0].description,
    description: 'Token usage cost totals metered billing task runs consumption dashboard',
    icon: 'barChart',
  },
  {
    id: 'billing-history',
    path: '/billing/history',
    name: genticBillingPage.categories[1].title,
    shortDescription: genticBillingPage.categories[1].description,
    description: 'Payment history billable task runs invoices billing records charges',
    icon: 'receipt',
  },
  {
    id: 'billing-plans',
    path: '/billing/plans',
    name: genticBillingPage.categories[2].title,
    shortDescription: genticBillingPage.categories[2].description,
    description: 'Subscription plans tiers sales provisioning enterprise pricing packages',
    icon: 'payment',
  },
  {
    id: 'settings',
    path: '/settings',
    name: genticSettingsPage.title,
    shortDescription: genticSettingsPage.subtitle,
    description:
      'Settings workspace operator defaults appearance team users branding notifications API keys account',
    icon: 'settings',
  },
  {
    id: 'settings-general',
    path: '/settings/general',
    name: genticGeneralSettingsPage.title,
    shortDescription: genticGeneralSettingsPage.subtitle,
    description:
      'General settings dashboard theme sizing color mode model defaults chat appearance operator UI',
    icon: 'settings',
  },
  {
    id: 'settings-users',
    path: '/settings/users',
    name: genticTeamSettingsPage.title,
    shortDescription: genticTeamSettingsPage.subtitle,
    description:
      'User management team members invite roles RBAC admin manager editor viewer workspace access',
    icon: 'people',
  },
  {
    id: 'settings-team',
    path: '/settings/team',
    name: genticTeamSettingsPage.title,
    shortDescription: genticTeamSettingsPage.subtitle,
    description: 'Team settings members invite roles workspace tenant collaboration access control',
    icon: 'people',
  },
  {
    id: 'settings-branding',
    path: '/settings/branding',
    name: genticBrandingSettingsPage.title,
    shortDescription: genticBrandingSettingsPage.subtitle,
    description:
      'Branding widget theme colors logo custom CSS customer facing appearance chat widget style',
    icon: 'palette',
  },
  {
    id: 'settings-notifications',
    path: '/settings/notifications',
    name: genticNotificationsSettingsPage.title,
    shortDescription: genticNotificationsSettingsPage.subtitle,
    description:
      'Notifications email in-app alerts chat widget preferences operator notification settings',
    icon: 'notifications',
  },
  {
    id: 'settings-api',
    path: '/settings/api',
    name: genticApiSettingsPage.title,
    shortDescription: genticApiSettingsPage.subtitle,
    description:
      'API keys webhooks programmatic access gentic admin APIs revoke create secrets tokens',
    icon: 'api',
  },
  {
    id: 'support',
    path: '/support',
    name: genticSupportPage.title,
    shortDescription: genticSupportPage.subtitle,
    description:
      'Support documentation help center API docs contact training onboarding operator resources',
    icon: 'support',
  },
  {
    id: 'support-help',
    path: '/support/help',
    name: genticSupportPage.categories[0].title,
    shortDescription: genticSupportPage.categories[0].description,
    description:
      'Help center common operator tasks agents knowledge workflows integrations team onboarding FAQ',
    icon: 'help',
  },
  {
    id: 'support-api-docs',
    path: '/support/api-docs',
    name: genticSupportPage.categories[1].title,
    shortDescription: genticSupportPage.categories[1].description,
    description:
      'API documentation gentic admin REST endpoints agents knowledge workflows integrations observability',
    icon: 'book',
  },
  {
    id: 'support-contact',
    path: '/support/contact',
    name: genticSupportPage.categories[2].title,
    shortDescription: genticSupportPage.categories[2].description,
    description: 'Contact support email help platform assistance operator issues tickets',
    icon: 'support',
  },
  {
    id: 'support-training',
    path: '/support/training',
    name: genticSupportPage.categories[3].title,
    shortDescription: genticSupportPage.categories[3].description,
    description: 'Training resources onboarding guides tutorials operator education workshops',
    icon: 'school',
  },
];
