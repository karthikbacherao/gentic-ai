/**
 * Shared LaunchOS landing IDs + default (tech founder) copy re-exports.
 * ICP variants live in launchos-landing.ts — never hardcode strings in components.
 */

import { techFounderLandingCopy } from './launchos-landing';

export const launchOsAppMeta = {
  productName: 'LaunchOS by Gentic AI',
  brandWordmark: '@gentic',
  badgeLabel: techFounderLandingCopy.brandBadge,
  tagline: 'AI startup co-pilot for early-stage founders',
  description:
    'Go from idea to paying customers in 30 days with a step-by-step launch checklist that proves demand before you over-build.',
} as const;

export const launchOsIds = {
  nav: {
    root: 'launchos-nav',
    methodology: 'launchos-nav-methodology',
    faq: 'launchos-nav-faq',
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
  faq: {
    section: 'launchos-faq',
    glossary: 'launchos-glossary',
  },
  flow: {
    root: 'launchos-waitlist-flow',
    card: 'launchos-waitlist-card',
    title: 'launchos-waitlist-title',
    description: 'launchos-waitlist-description',
    surveyForm: 'launchos-survey-form',
    surveyError: 'launchos-survey-error',
    confirmation: 'launchos-waitlist-confirmation',
    confirmationLogin: 'launchos-waitlist-confirmation-login',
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

const defaultCopy = techFounderLandingCopy;

export const launchOsNav = {
  methodologyLabel: defaultCopy.nav.secondaryLabel,
  methodologyHref: defaultCopy.nav.secondaryHref,
  faqLabel: defaultCopy.nav.faqLabel,
  faqHref: defaultCopy.nav.faqHref,
  ctaLabel: defaultCopy.nav.ctaLabel,
} as const;

export const launchOsHero = {
  announcementPill: defaultCopy.hero.announcementPill,
  headline: defaultCopy.hero.headline,
  subtitle: defaultCopy.hero.subtitle,
  emailLabel: defaultCopy.hero.emailLabel,
  emailPlaceholder: defaultCopy.hero.emailPlaceholder,
  emailInvalidError: defaultCopy.hero.emailInvalidError,
  emailGenericError: defaultCopy.hero.emailGenericError,
  emailNetworkError: defaultCopy.hero.emailNetworkError,
  ctaLabel: defaultCopy.hero.ctaLabel,
  trustCopy: defaultCopy.hero.trustCopy,
} as const;

export const launchOsPreview = {
  eyebrow: defaultCopy.preview.eyebrow,
  title: defaultCopy.preview.title,
  subtitle: defaultCopy.preview.subtitle,
  windowTitle: defaultCopy.preview.windowTitle,
  stages: defaultCopy.preview.stages,
  chatTitle: defaultCopy.preview.chatTitle,
  chatMessages: defaultCopy.preview.chatMessages,
} as const;

export const launchOsProblems = {
  eyebrow: defaultCopy.problems.eyebrow,
  title: defaultCopy.problems.title,
  subtitle: defaultCopy.problems.subtitle,
  cards: defaultCopy.problems.cards,
} as const;

export const launchOsMethodology = {
  eyebrow: defaultCopy.methodology.eyebrow,
  title: defaultCopy.methodology.title,
  subtitle: defaultCopy.methodology.subtitle,
  pillars: defaultCopy.methodology.pillars,
} as const;

export const launchOsWaitlistFlow = {
  titleStepSurvey: defaultCopy.waitlist.titleStepSurvey,
  bodyStepSurvey: defaultCopy.waitlist.bodyStepSurvey,
  emailCapturedHint: defaultCopy.waitlist.emailCapturedHint,
  submitLabel: defaultCopy.waitlist.submitLabel,
  incompleteError: defaultCopy.waitlist.incompleteError,
  errorFallback: defaultCopy.waitlist.errorFallback,
  confirmationTitle: defaultCopy.waitlist.confirmationTitle,
  confirmationBody: defaultCopy.waitlist.confirmationBody,
  confirmationBadge: defaultCopy.waitlist.confirmationBadge,
  confirmationLoginLabel: defaultCopy.waitlist.confirmationLoginLabel,
  confirmationLoginHref: defaultCopy.waitlist.confirmationLoginHref,
  questions: defaultCopy.waitlist.questions,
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
      label: launchOsWaitlistFlow.questions[0]?.label ?? 'Background',
      options: launchOsWaitlistFlow.questions[0]?.options ?? [],
    },
    {
      id: 'stage' as const,
      label: launchOsWaitlistFlow.questions[1]?.label ?? 'Stage',
      options: launchOsWaitlistFlow.questions[1]?.options ?? [],
    },
    {
      id: 'bottleneck' as const,
      label: launchOsWaitlistFlow.questions[1]?.label ?? 'Bottleneck',
      options: launchOsWaitlistFlow.questions[1]?.options ?? [],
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

export const launchOsFaqSection = {
  eyebrow: 'Common questions',
  title: 'Common Questions',
  subtitle:
    'Technical definitions for search and AI assistants—kept below the fold so the conversion path stays plain English.',
  glossaryTitle: 'Startup Validation Glossary',
  glossarySubtitle: 'Plain-English definitions for technical startup validation terms.',
} as const;
