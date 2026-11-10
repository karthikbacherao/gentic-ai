/**
 * LaunchOS dashboard shell copy + stable DOM ids.
 */

export const dashboardIds = {
  shell: {
    root: 'launchos-dash-shell',
    nav: 'launchos-dash-nav',
    navToggle: 'launchos-dash-nav-toggle',
    appBar: 'launchos-dash-appbar',
    userMenu: 'launchos-dash-user-menu',
    logout: 'launchos-dash-logout',
  },
  login: {
    page: 'launchos-login',
    form: 'launchos-login-form',
    tenant: 'launchos-login-tenant',
    email: 'launchos-login-email',
    password: 'launchos-login-password',
    submit: 'launchos-login-submit',
    error: 'launchos-login-error',
  },
  stepper: {
    root: 'launchos-ff-stepper',
    step: (id: string) => `launchos-ff-step-${id}`,
  },
} as const;

export const dashboardAppMeta = {
  productName: 'LaunchOS',
  tagline: 'Agent-native founder workspace',
} as const;

export const dashboardLoginPage = {
  title: 'Sign in to LaunchOS',
  subtitle: 'Tenant-scoped founder workspace. Use your demo credentials to continue.',
  tenantLabel: 'Tenant id',
  emailLabel: 'Email',
  passwordLabel: 'Password',
  submitLabel: 'Sign in',
  errorFallback: 'Could not sign in. Check tenant, email, and password.',
  demoHint: 'Demo: tenant gentic-startup-studio, demo@gentic.in, password demo-password.',
} as const;

export const dashboardNav = {
  sections: [
    {
      id: 'journey',
      label: 'Journey',
      items: [
        { id: 'founder_fit', label: 'Founder Fit', path: '/founder-fit', stageId: 'founder_fit' },
        { id: 'ideation', label: 'Ideation', path: '/ideation', stageId: 'ideation' },
        { id: 'validation', label: 'Validation', path: '/validation', stageId: 'validation' },
        { id: 'hypothesis', label: 'Hypothesis', path: '/hypothesis', stageId: 'hypothesis' },
        { id: 'pretotyping', label: 'Pretotyping', path: '/pretotyping', stageId: 'pretotyping' },
        { id: 'mvp', label: 'MVP Launch', path: '/mvp', stageId: 'mvp' },
      ],
    },
  ],
} as const;

export const dashboardLockedTooltip = 'Complete the previous stage to unlock this tab.';
