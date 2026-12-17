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
        { id: 'overview', label: 'Overview', path: '/app', icon: 'dashboard' },
        { id: 'items', label: 'Items', path: '/items', icon: 'list' },
        { id: 'settings', label: 'Settings', path: '/settings', icon: 'settings' },
      ],
    },
  ],
} as const;

export const starterIds = {
  marketing: {
    page: 'starter-marketing',
    appBar: 'starter-marketing-appbar',
    title: 'starter-marketing-title',
    cta: 'starter-marketing-cta',
    login: 'starter-marketing-login',
    footer: 'starter-marketing-footer',
  },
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

/** Chrome around the public marketing homepage (AppBar / footer). */
export const starterMarketingChrome = {
  loginLabel: 'Log in',
  loginHref: '/login?next=/app',
  primaryCtaLabel: 'Get started',
  primaryCtaHref: '/login?next=/app',
  footerTagline: 'Agent-native products on a deployable Gentic baseline.',
  footerLinks: [
    { label: 'Build with Gentic AI', href: 'https://gentic.in', external: true },
    { label: 'Log in', href: '/login?next=/app', external: false },
    { label: 'Workspace', href: '/app', external: false },
  ],
} as const;

/** Public marketing homepage (`/`) — keep outside the authenticated `(app)` shell. */
export const starterMarketingPage = {
  productName: 'Gentic Starter',
  heroTitle: 'Build agent-native products on a proven baseline',
  heroSubtitle:
    'Starter is the coding-standard template Cloud Agents extend: CMS-driven copy, tenant-isolated data, and a modular App Router shell.',
  primaryCtaLabel: starterMarketingChrome.primaryCtaLabel,
  primaryCtaHref: starterMarketingChrome.primaryCtaHref,
  secondaryCtaLabel: 'View product overview',
  secondaryCtaHref: '/app',
  sections: [
    {
      id: 'hero',
      kind: 'hero',
      headline: 'Build agent-native products on a proven baseline',
      body: 'Starter is the coding-standard template Cloud Agents extend: CMS-driven copy, tenant-isolated data, and a modular App Router shell.',
      ctaLabel: starterMarketingChrome.primaryCtaLabel,
      ctaHref: starterMarketingChrome.primaryCtaHref,
    },
    {
      id: 'problem',
      kind: 'problem',
      headline: 'Ship without reinventing the platform',
      body: 'Skip re-building auth, tenancy, theming, and agent wiring for every new product.',
      bullets: [
        'Auth and tenant isolation already wired',
        'CMS-driven copy agents can rewrite safely',
        'Platform DB contracts stay deployable',
      ],
    },
    {
      id: 'solution',
      kind: 'solution',
      headline: 'A scaffold agents can extend safely',
      body: 'Clear CMS, design-doc conventions, and platform DB contracts keep generated apps deployable.',
    },
    {
      id: 'features',
      kind: 'features',
      headline: 'What ships in the baseline',
      body: 'Reusable building blocks for the first validated MVP.',
      bullets: [
        'Public marketing homepage with section templates',
        'Authenticated App Router shell at /app',
        'Tenant-scoped demo data and login',
      ],
    },
    {
      id: 'final_cta',
      kind: 'final_cta',
      headline: 'Ready to open the workspace?',
      body: 'Sign in with the demo tenant to explore the authenticated product shell.',
      ctaLabel: 'Sign in',
      ctaHref: '/login?next=/app',
    },
  ],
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
  /** Prefer `formatDemoLoginHint()` from `@/lib/constants` at render time. */
  demoHint: 'Demo credentials come from env — see .env.example (NEXT_PUBLIC_DEMO_* / STARTER_DEMO_PASSWORD).',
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

/** Static placeholders only — runtime profile uses resolveDemoUser* from `@/lib/constants`. */
export const starterUserProfile = {
  name: 'Starter Demo',
  email: 'demo@example.com',
  role: 'admin',
} as const;
