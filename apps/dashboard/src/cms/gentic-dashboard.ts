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

export const genticIntegrationsPage = {
  title: 'Integrations',
  subtitle:
    'Connect CRM, marketing, ticketing, and API vendors with validate-on-save keys and integration profiles.',
} as const;

export const genticPlaygroundPage = {
  title: 'Playground',
  subtitle: 'Preview and test agents from your tenant before deploying to production surfaces.',
  defaultDescription: 'Gentic operator agent preview.',
  emptyAgents: 'Create an agent first, then return here to preview it.',
  selectAgent: 'Select an agent to open the live preview shell.',
  chatNote:
    'Chat responses in this preview use demo simulation. Full voice/runtime testing uses the Askable playground stack.',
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
