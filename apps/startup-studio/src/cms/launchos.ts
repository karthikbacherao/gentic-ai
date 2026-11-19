/**
 * All visible LaunchOS landing-page copy, nav, survey options, and stable DOM ids.
 * Keep user-facing strings here — never hardcode them in page components.
 */

export const launchOsAppMeta = {
  productName: 'LaunchOS by Gentic AI',
  brandWordmark: '@gentic',
  badgeLabel: 'LaunchOS',
  tagline: 'Agent-native workspace for early-stage startup founders',
  description:
    'Guided 0 to MVP in 30 days. Stage-gated problem validation, Mom Test discovery, and pretotyping—so you never build what nobody wants.',
} as const;

export const launchOsIds = {
  nav: {
    root: 'launchos-nav',
    methodology: 'launchos-nav-methodology',
    cta: 'launchos-nav-cta',
  },
  hero: {
    section: 'launchos-hero',
    emailForm: 'launchos-hero-email-form',
    emailLabel: 'launchos-hero-email-label',
    emailInput: 'launchos-hero-email-input',
    emailError: 'launchos-hero-email-error',
    submit: 'launchos-hero-submit',
  },
  preview: {
    section: 'launchos-preview',
    stageCard: (id: string) => `launchos-stage-${id}`,
    chatPanel: 'launchos-agent-chat',
  },
  problems: {
    section: 'launchos-problems',
  },
  methodology: {
    section: 'launchos-methodology',
  },
  flow: {
    root: 'launchos-waitlist-flow',
    card: 'launchos-waitlist-card',
    title: 'launchos-waitlist-title',
    description: 'launchos-waitlist-description',
    surveyForm: 'launchos-survey-form',
    surveyError: 'launchos-survey-error',
    confirmation: 'launchos-waitlist-confirmation',
    question: (id: string) => `launchos-survey-${id}`,
    questionLabel: (id: string) => `launchos-survey-${id}-label`,
    option: (questionId: string, option: string) =>
      `launchos-survey-${questionId}-${option.toLowerCase().replace(/\s+/g, '-')}`,
    submit: 'launchos-survey-submit',
  },
  /** @deprecated Use launchOsIds.flow — kept for transitional imports. */
  modal: {
    root: 'launchos-waitlist-flow',
    title: 'launchos-waitlist-title',
    description: 'launchos-waitlist-description',
    surveyForm: 'launchos-survey-form',
    surveyError: 'launchos-survey-error',
    question: (id: string) => `launchos-survey-${id}`,
    questionLabel: (id: string) => `launchos-survey-${id}-label`,
    option: (questionId: string, option: string) =>
      `launchos-survey-${questionId}-${option.toLowerCase().replace(/\s+/g, '-')}`,
    captureEmail: 'launchos-survey-capture-email',
    close: 'launchos-survey-close',
    submit: 'launchos-survey-submit',
  },
  footer: {
    root: 'launchos-footer',
  },
} as const;

export const launchOsNav = {
  methodologyLabel: 'Methodology',
  methodologyHref: `#${launchOsIds.methodology.section}`,
  ctaLabel: 'Get Priority Access',
} as const;

export const launchOsHero = {
  announcementPill: 'Agent-Native Workspace for Founders',
  headline: 'Guided 0 to MVP in 30 days',
  subtitle:
    'LaunchOS guides early-stage founders through stage-gated problem validation, Mom Test customer discovery, and high-intent pretotyping—ensuring you never build what nobody wants.',
  emailLabel: 'Work email',
  emailPlaceholder: 'founder@startup.com',
  emailInvalidError: 'Enter a valid email address.',
  emailGenericError: 'Could not join waitlist. Try again.',
  emailNetworkError: 'Network error. Check your connection and try again.',
  ctaLabel: 'Request Priority Access',
  trustCopy: 'Built on battle-tested frameworks from YC, Sequoia, and Stanford d.school.',
} as const;

export const launchOsPreview = {
  eyebrow: 'Product concept',
  title: 'A stage-gated workspace that refuses to let you skip discovery.',
  subtitle:
    'Click a phase to preview how LaunchOS agents keep founders honest—from founder fit through smoke-test pretotyping.',
  windowTitle: 'LaunchOS — Founder Workspace',
  stages: [
    {
      id: 'phase-1',
      title: 'Phase 1: Founder Fit',
      description: 'Stress-test founder-problem fit before you fall in love with a solution.',
      status: 'Complete',
    },
    {
      id: 'phase-2',
      title: 'Phase 2: Unbiased Discovery',
      description: 'Mom Test scripts + interview synthesis without solution bias.',
      status: 'In progress',
    },
    {
      id: 'phase-3',
      title: 'Phase 3: RAT & Lean Canvas',
      description: 'Riskiest Assumption Tests mapped onto a living Lean Canvas.',
      status: 'Locked',
    },
    {
      id: 'phase-4',
      title: 'Phase 4: Smoke Test Pretotyping',
      description: 'High-intent pretotypes that measure demand before you write product code.',
      status: 'Locked',
    },
  ],
  chatTitle: 'LaunchOS Agent',
  chatMessages: [
    {
      role: 'agent' as const,
      text: 'You logged 12 discovery interviews, but only 4 mention a hair-on-fire pain. Phase 3 stays locked.',
    },
    {
      role: 'user' as const,
      text: 'Can we start scaffolding the MVP anyway? I already sketched the architecture.',
    },
    {
      role: 'agent' as const,
      text: 'Stage-gate rule: 30+ validated pain signals required. Coding unlocks after Phase 2 evidence clears the threshold. Want me to draft the next Mom Test script?',
    },
  ],
} as const;

export const launchOsProblems = {
  eyebrow: 'Why founders stall',
  title: 'Problem vs. Solution',
  subtitle: 'LaunchOS removes the three failure modes that kill early startups before product-market fit.',
  cards: [
    {
      id: 'schlep',
      icon: 'flame' as const,
      title: 'Eliminate Schlep Blindness',
      description: "Strips fake problems and isolates true 'hair on fire' customer pain.",
    },
    {
      id: 'mom-test',
      icon: 'messages' as const,
      title: 'Unbiased Mom Test Discovery',
      description:
        'Agent drafts discovery scripts and synthesizes interview transcripts without solution bias.',
    },
    {
      id: 'code-locks',
      icon: 'lock' as const,
      title: 'Stage-Gated Code Locks',
      description: 'Blocks premature coding until 30+ validated customer pain signals are logged.',
    },
  ],
} as const;

export const launchOsMethodology = {
  eyebrow: 'Methodology',
  title: 'Stage gates, not vibes.',
  subtitle:
    'LaunchOS operationalizes founder frameworks into enforceable workspace rules—so progress is earned with evidence, not optimism.',
  pillars: [
    {
      title: 'Problem validation first',
      description: 'Every sprint starts with pain evidence, not feature ideas.',
    },
    {
      title: 'Mom Test by default',
      description: 'Scripts and synthesis reject compliments, hypotheticals, and leading questions.',
    },
    {
      title: 'Pretotype before prototype',
      description: 'Demand signals unlock build work. Code is a privilege, not a starting point.',
    },
  ],
} as const;

export const launchOsWaitlistFlow = {
  titleStepSurvey: 'Tell us about your founder journey',
  bodyStepSurvey: 'Three quick questions help us prioritize your Stage-Gate Assessment Kit.',
  emailCapturedHint: 'Email locked in — finish your application below.',
  submitLabel: 'Complete Application',
  incompleteError: 'Please answer all three questions.',
  errorFallback: 'Something went wrong. Please try again.',
  confirmationTitle: "You're on the priority queue.",
  confirmationBody: 'Check your inbox for your Stage-Gate Assessment Kit.',
  confirmationBadge: 'Priority access confirmed',
  questions: [
    {
      id: 'founderPersona' as const,
      formKey: 'founderPersona' as const,
      label: 'What best describes your background?',
      options: ['Technical', 'Domain Insider', 'Growth', 'Serial Founder'] as const,
    },
    {
      id: 'stage' as const,
      formKey: 'stage' as const,
      label: 'What stage are you in?',
      options: ['Ideation', 'Validating Problem', 'Building MVP', 'Post-Launch'] as const,
    },
    {
      id: 'mainBottleneck' as const,
      formKey: 'mainBottleneck' as const,
      label: 'What is your biggest current bottleneck?',
      options: [
        'Customer Interviews',
        'Scope Creep',
        'Finding Initial Users',
        'Technical Execution',
        'Fundraising / Capital',
        'Other',
      ] as const,
      otherPlaceholder: 'Describe your bottleneck in a sentence…',
    },
  ],
} as const;

/** @deprecated Prefer launchOsWaitlistFlow */
export const launchOsWaitlistModal = {
  titleStepEmail: 'You’re on the list',
  bodyStepEmail: launchOsWaitlistFlow.bodyStepSurvey,
  titleStepSurvey: launchOsWaitlistFlow.titleStepSurvey,
  bodyStepSurvey: launchOsWaitlistFlow.bodyStepSurvey,
  titleStepDone: launchOsWaitlistFlow.confirmationTitle,
  bodyStepDone: launchOsWaitlistFlow.confirmationBody,
  questions: [
    {
      id: 'background' as const,
      label: launchOsWaitlistFlow.questions[0].label,
      options: launchOsWaitlistFlow.questions[0].options,
    },
    {
      id: 'stage' as const,
      label: launchOsWaitlistFlow.questions[1].label,
      options: launchOsWaitlistFlow.questions[1].options,
    },
    {
      id: 'bottleneck' as const,
      label: launchOsWaitlistFlow.questions[2].label,
      options: launchOsWaitlistFlow.questions[2].options,
    },
  ],
  captureEmailLabel: 'Capture email first',
  continueLabel: 'Continue',
  submitLabel: launchOsWaitlistFlow.submitLabel,
  closeLabel: 'Close',
  incompleteError: launchOsWaitlistFlow.incompleteError,
  errorFallback: launchOsWaitlistFlow.errorFallback,
  bodyNeedEmail: 'Enter your email on the landing page first, then complete the qualifier.',
} as const;

export const launchOsFooter = {
  copyright: '@gentic AI © 2026. All rights reserved.',
} as const;
