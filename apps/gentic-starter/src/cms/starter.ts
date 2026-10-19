/**
 * Visible copy, navigation, and stable DOM ids for Gentic Starter.
 * Keep all website and dashboard content here — never hardcode user-facing
 * strings in page components.
 */

import { APP_VERSION } from '@/lib/constants';

export const starterNav = {
  sections: [
    {
      id: 'workspace',
      label: 'Workspace',
      items: [
        { id: 'overview', label: 'Overview', path: '/', icon: 'dashboard' },
        { id: 'items', label: 'Items', path: '/items', icon: 'list' },
        { id: 'settings', label: 'Settings', path: '/settings', icon: 'settings' },
      ],
    },
  ],
} as const;

export const starterIds = {
  overview: {
    page: 'starter-overview',
    title: 'starter-overview-title',
    healthStatus: 'starter-health-status',
  },
  items: {
    page: 'starter-items',
    form: 'starter-items-form',
    title: 'starter-item-title',
    submit: 'starter-item-submit',
    table: 'starter-items-table',
    empty: 'starter-items-empty',
    error: 'starter-items-error',
  },
  settings: {
    page: 'starter-settings',
    themeSelect: 'starter-theme-select',
    sizingSelect: 'starter-sizing-select',
    colorSchemeSelect: 'starter-color-scheme-select',
  },
  login: {
    page: 'starter-login',
    form: 'starter-login-form',
    tenant: 'starter-login-tenant',
    email: 'starter-login-email',
    password: 'starter-login-password',
    submit: 'starter-login-submit',
    error: 'starter-login-error',
    colorSchemeToggle: 'starter-login-color-scheme',
  },
  shell: {
    logout: 'starter-logout',
  },
} as const;

export const starterOverviewPage = {
  title: 'Overview',
  subtitle: 'Starter workspace for Gentic apps that Cloud Agents can extend.',
  intro:
    'This app is the coding-standard baseline for a new Gentic product. Visible copy lives in CMS, UI uses local MUI layouts, and every major feature has a design doc.',
  steps: [
    {
      stepNumber: '1',
      title: 'Read the architecture',
      description: 'Start with docs/architecture before changing structure or adding services.',
    },
    {
      stepNumber: '2',
      title: 'Write a design doc',
      description: 'Each major feature gets its own design doc, linked from the README.',
    },
    {
      stepNumber: '3',
      title: 'Ship with tests',
      description: 'Add unit, integration, and e2e coverage for the behavior you change.',
    },
  ],
  healthCard: {
    title: 'API health',
    loading: 'Checking health…',
    healthy: 'Healthy',
    unhealthy: 'Unhealthy',
  },
} as const;

export const starterLoginPage = {
  title: 'Sign in',
  subtitle: 'Logins are scoped by tenant id. The demo tenant maps to the gentic_starter Postgres schema.',
  tenantLabel: 'Tenant id',
  emailLabel: 'Email',
  passwordLabel: 'Password',
  submitLabel: 'Sign in',
  errorFallback: 'Could not sign in. Check tenant, email, and password.',
  demoHint: 'Demo: tenant gentic-starter, demo@gentic.in, password demo-password.',
} as const;

export const starterShellCopy = {
  logoutLabel: 'Sign out',
} as const;

export const starterItemsPage = {
  title: 'Items',
  subtitle: 'Tenant-scoped sample records. Reads and writes go through the database service (memory or Prisma).',
  addLabel: 'Add item',
  titleFieldLabel: 'Title',
  titlePlaceholder: 'Onboard first customer',
  emptyState: 'No items yet. Add one to verify the tenant-scoped API.',
  loadError: 'Could not load items.',
  saveError: 'Could not save the item.',
  deleteLabel: 'Delete',
} as const;

export const starterSettingsPage = {
  title: 'Settings',
  subtitle: 'Theming, spacing, and tenancy conventions for this starter.',
  theming: {
    title: 'Theming',
    body: 'Five light styles live in src/theme/styles: dashboard, modern, classic, grayscale, and shadcn. Dark mode switches to the dedicated dark theme. Choose style, color mode, and spacing in the app bar or below.',
  },
  tenancy: {
    title: 'Tenancy',
    body: 'DB access and logins use tenantId. The app occupies Postgres schema gentic_starter so it stays isolated from other products. Tenant ids are rejected when they collide with reserved schemas or other apps. Row isolation still uses tenantId and userId.',
  },
  cms: {
    title: 'CMS',
    body: 'Navigation, page titles, empty states, and test ids belong in src/cms. Do not hardcode visible copy in pages.',
  },
} as const;

export const starterThemeOptions = {
  label: 'Theme style',
  items: [
    { id: 'dashboard', label: 'Dashboard', description: 'Gentic operator blue, refined surfaces.' },
    { id: 'modern', label: 'Modern', description: 'Teal and violet, larger radius.' },
    { id: 'classic', label: 'Classic', description: 'Traditional MUI blue and magenta, sharp corners.' },
    { id: 'grayscale', label: 'Grayscale', description: 'Monochrome, high contrast.' },
    { id: 'shadcn', label: 'Shadcn', description: 'Neutral shadcn-style surfaces with purple accent.' },
  ],
} as const;

export const starterColorSchemeOptions = {
  label: 'Color mode',
  items: [
    { id: 'light', label: 'Light' },
    { id: 'dark', label: 'Dark' },
  ],
} as const;

export const starterSizingOptions = {
  label: 'Spacing',
  items: [
    { id: 'dense', label: 'Dense' },
    { id: 'compact', label: 'Compact' },
    { id: 'comfortable', label: 'Comfortable' },
  ],
} as const;

export const starterAppMeta = {
  productName: 'Gentic Starter',
  version: APP_VERSION,
  tagline: 'Base template for Gentic apps operated by Cursor Cloud Agents',
} as const;

export const starterUserProfile = {
  name: 'Starter Demo',
  email: 'demo@gentic.in',
  role: 'admin',
} as const;
