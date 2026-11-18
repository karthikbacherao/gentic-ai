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
    modeSignIn: 'launchos-login-mode-signin',
    modeSignUp: 'launchos-login-mode-signup',
    name: 'launchos-login-name',
    email: 'launchos-login-email',
    password: 'launchos-login-password',
    confirmPassword: 'launchos-login-confirm-password',
    submit: 'launchos-login-submit',
    switchMode: 'launchos-login-switch-mode',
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
  titleSignIn: 'Sign in to LaunchOS',
  titleSignUp: 'Create your LaunchOS account',
  subtitleSignIn: 'Use your founder workspace credentials to continue.',
  subtitleSignUp: 'Create an account to start Founder Fit and unlock your workspace.',
  modeSignInLabel: 'Sign in',
  modeSignUpLabel: 'Sign up',
  nameLabel: 'Name',
  emailLabel: 'Email',
  passwordLabel: 'Password',
  confirmPasswordLabel: 'Confirm password',
  submitSignInLabel: 'Sign in',
  submitSignUpLabel: 'Create account',
  switchToSignUp: 'Need an account? Sign up',
  switchToSignIn: 'Already have an account? Sign in',
  errorFallback: 'Could not sign in. Check email and password.',
  signupErrorFallback: 'Could not create account. Try again.',
  passwordMismatchError: 'Passwords do not match.',
  /** @deprecated Demo credentials are no longer shown on the login page. */
  demoHint: '',
} as const;

export const dashboardNav = {
  sections: [
    {
      id: 'journey',
      label: 'Journey',
      items: [
        { id: 'founder_fit', label: 'Founder Fit', path: '/founder-fit', stageId: 'founder_fit' },
        { id: 'ideation', label: 'Ideation', path: '/ideation', stageId: 'ideation' },
        {
          id: 'market_research',
          label: 'Market Research',
          path: '/market-research',
          stageId: 'market_research',
        },
        {
          id: 'validation',
          label: 'Problem Validation',
          path: '/validation',
          stageId: 'validation',
        },
        {
          id: 'hypothesis',
          label: 'Prob/Solution Hypothesis',
          path: '/hypothesis',
          stageId: 'hypothesis',
        },
        {
          id: 'pretotyping',
          label: 'Customer Validation',
          path: '/pretotyping',
          stageId: 'pretotyping',
        },
        { id: 'mvp', label: 'MVP Scoping & PRD', path: '/mvp', stageId: 'mvp' },
        {
          id: 'mvp_launch',
          label: 'MVP Launch',
          path: '/mvp-launch',
          stageId: 'mvp_launch',
        },
      ],
    },
  ],
} as const;

export const dashboardLockedTooltip = 'Complete the previous stage to unlock this tab.';
