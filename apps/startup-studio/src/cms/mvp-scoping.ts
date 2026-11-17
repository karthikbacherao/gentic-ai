/**
 * MVP Scoping & Scope Reduction (Phase 7.1) CMS.
 */

export const mvpSectionIds = [
  'boundary',
  'candidates',
  'ruthless_editor',
  'prd',
] as const;
export type MvpCmsSectionId = (typeof mvpSectionIds)[number];

export const mvpIds = {
  page: 'launchos-mvp-page',
  section: (id: string) => ({
    root: `launchos-mvp-${id}`,
    explainer: `launchos-mvp-${id}-explainer`,
    form: `launchos-mvp-${id}-form`,
    report: `launchos-mvp-${id}-report`,
    error: `launchos-mvp-${id}-error`,
    back: `launchos-mvp-${id}-back`,
    continue: `launchos-mvp-${id}-continue`,
    visual: `launchos-mvp-${id}-visual`,
    field: (fieldId: string) => `launchos-mvp-${id}-${fieldId}`,
    fieldLabel: (fieldId: string) => `launchos-mvp-${id}-${fieldId}-label`,
  }),
  stepper: {
    root: 'launchos-mvp-stepper',
    step: (id: string) => `launchos-mvp-step-${id}`,
  },
  meter: 'launchos-mvp-budget-meter',
} as const;

export const mvpStepper = {
  title: 'MVP Scoping & Scope Reduction',
  description:
    'Phase 7.1: pick a scoping pathway, draft the smallest cohesive product within 100 credits (≈ 45 builder days), then lock an editable MVP PRD.',
  sections: [
    { id: 'boundary', label: 'Boundary + Pathway' },
    { id: 'candidates', label: 'Candidates + Journeys' },
    { id: 'ruthless_editor', label: 'Refine' },
    { id: 'prd', label: 'Final PRD' },
  ],
} as const;

/** Five-framework table — required in 7.1.1 explainer. */
export const mvpFrameworkRows = [
  {
    name: 'YC hair-on-fire wedge + 30–45d / 100-credit cap',
    mvpDefinition:
      'Fastest loop for one acute bottleneck; do things that don’t scale.',
    scopingError: 'Platform sprawl; multi-module v1',
  },
  {
    name: 'Kniberg vertical slice',
    mvpDefinition: 'End-to-end input→output vehicle from day 1.',
    scopingError: 'Orphan engines with no usable UI/export',
  },
  {
    name: 'Ries validated learning',
    mvpDefinition: 'Smallest increment completing Build–Measure–Learn.',
    scopingError: 'Vanity features not testing remaining RATs',
  },
  {
    name: 'MoSCoW ruthless editor',
    mvpDefinition: 'Must / Should / Could / Won’t + explicit v2 backlog.',
    scopingError: 'Enterprise bloat before revenue',
  },
  {
    name: 'Cagan 4 risks',
    mvpDefinition: 'Value · Usability · Feasibility · Viability.',
    scopingError: 'Omitting trust killers or unit-econ breakers',
  },
] as const;

/**
 * Feature priority UI:
 * - `must_nice` (default): single column P0 Must have · P1 Nice to have · P2 Backlog/Future
 * - `moscow`: separate Pri + MoSCoW columns (only when a pathway opts in)
 */
export type MvpFeaturePriorityMode = 'must_nice' | 'moscow';

export const mvpPathwayCms = {
  S1: {
    label: 'S1 · YC Wedge + Cap',
    blurb:
      'Confirm one hair-on-fire wedge, seed Must-Haves from landing promises, draft features, attach journeys, prune to budget.',
    bestFit: 'Most bootstrapped B2B wedges (default)',
    recommended: true,
    featurePriorityMode: 'must_nice' as MvpFeaturePriorityMode,
  },
  S2: {
    label: 'S2 · Kniberg Vertical Slice',
    blurb:
      'Draft 1–2 happy-path journeys first (5–7 steps), tag the features each journey spans, then prune credits.',
    bestFit: 'Workflow products where orphan engines are the risk',
    recommended: false,
    featurePriorityMode: 'must_nice' as MvpFeaturePriorityMode,
  },
  S3: {
    label: 'S3 · Ries / RAT Learning',
    blurb:
      'Keep only features that test Top 3 RATs or activation; drop non-learning rows before journeys and prune.',
    bestFit: 'When remaining RATs still dominate the build decision',
    recommended: false,
    featurePriorityMode: 'must_nice' as MvpFeaturePriorityMode,
  },
  S4: {
    label: 'S4 · Cagan 4-Risk Audit',
    blurb:
      'Score each candidate 1–5 on Value / Usability / Feasibility / Viability; keep the high-scoring feasible set.',
    bestFit: 'Complex trust / unit-econ / feasibility tradeoffs',
    recommended: false,
    featurePriorityMode: 'must_nice' as MvpFeaturePriorityMode,
  },
} as const;

export function pathwayFeaturePriorityMode(
  pathwayId: keyof typeof mvpPathwayCms | string | undefined,
): MvpFeaturePriorityMode {
  if (pathwayId && pathwayId in mvpPathwayCms) {
    return mvpPathwayCms[pathwayId as keyof typeof mvpPathwayCms].featurePriorityMode;
  }
  return 'must_nice';
}

export const mvpBudgetCopy = {
  creditsExplainer:
    'You have 100 credits to scope this MVP. That budget maps to about 45 builder days. Estimate every feature in days — LaunchOS converts days → credits internally.',
  meterTemplate: 'Must-Have software: {days}d / {cap}d · {credits} / {budget} credits',
  defaultCreditBudget: 100,
  defaultDayCap: 45,
} as const;

export const mvpExplainers: Record<
  MvpCmsSectionId,
  {
    title: string;
    whyItMatters: string;
    methodName: string;
    methodBlurb: string;
    example: string;
    pitfalls: string[];
    successMetric?: string;
    visual: {
      type: 'process_steps' | 'none';
      ariaLabel: string;
      caption: string;
      steps?: Array<{ id: string; title: string; blurb?: string }>;
    };
  }
> = {
  boundary: {
    title: 'Boundary + Pathway',
    whyItMatters:
      'Validated demand is not a product plan. Calibrate the wedge, pick how you’ll scope, and lock the 100-credit / ~45-day budget before drafting features.',
    methodName: 'Five frameworks → one pathway',
    methodBlurb:
      'YC wedge + cap, Kniberg slice, Ries learning, MoSCoW, and Cagan 4-risks. You pick one interactive pathway (default S1); all paths share the same Refine step and Final PRD.',
    example:
      '“For [ICP], ship only the workflow that kills [landing promise] within 45 days — everything else is Should/Could.”',
    pitfalls: [
      'Skipping the pathway and jumping to a feature dump',
      'Treating 100 credits as infinite runway',
      'Ignoring Cagan risks that kill trust or unit economics',
    ],
    successMetric: 'Pathway selected + wedge + budget confirmed + 4-risks reviewed',
    visual: {
      type: 'process_steps',
      ariaLabel: 'Boundary calibration steps',
      caption: 'Explainer → Pathway page → Prefill with AI → Calibrate → Lock',
      steps: [
        { id: 'fw', title: 'Frameworks', blurb: 'Read the five-framework table' },
        { id: 'path', title: 'Pathway', blurb: 'Own page — pick S1–S4 (S1 default)' },
        { id: 'ai', title: 'Prefill with AI', blurb: 'Draft wedge / risks / budget from Phase 4–6' },
        { id: 'cal', title: 'Calibrate', blurb: 'Edit wedge · 4 risks · budget' },
        { id: 'lock', title: 'Lock', blurb: 'Confirm before candidates' },
      ],
    },
  },
  candidates: {
    title: 'Candidates + Journeys',
    whyItMatters:
      'Draft happy-path journeys first (user-action steps). Tag Must-Have features on each journey with chips — Pri/Sev/days come later in Refine.',
    methodName: 'Journeys first, then shortlist',
    methodBlurb:
      'Approve 1–4 journeys with feature chips covering every Must-Have, then shortlist. Pathway S1–S4 only changes how Prefill drafts.',
    example: 'Approve UJ-01 + UJ-02 tagged FEAT-01…FEAT-04, then shortlist those features.',
    pitfalls: [
      'More than 4 journeys before Soft Launch',
      'Continuing to shortlist while Must-Haves are missing from journey chips',
      'Spending time on Pri/Sev before Refine',
    ],
    successMetric: 'Every Must-Have tagged on a journey + ≥1 shortlisted feature',
    visual: {
      type: 'process_steps',
      ariaLabel: 'Candidates process',
      caption: 'Prefill → Draft journeys + chips → Shortlist → Lock',
      steps: [
        { id: 'gen', title: 'Prefill', blurb: 'Pathway-aware draft' },
        { id: 'uj', title: 'Journeys', blurb: 'Steps + feature chips' },
        { id: 'feat', title: 'Shortlist', blurb: 'Keep / drop features' },
      ],
    },
  },
  ruthless_editor: {
    title: 'Refine',
    whyItMatters:
      'Assign Priority and Severity, estimate days, and fit Must-Have software inside the credit/day budget before the Final PRD.',
    methodName: 'Pri · Sev · budget meter',
    methodBlurb:
      'P0 Must have counts toward eng budget. P1 Nice and P2 Backlog do not. Hybrid counts 50% of eng days; concierge counts 0.',
    example: 'Demote SSO to P2 Backlog; keep citation export as P0 Must have (landing promise).',
    pitfalls: [
      'Keeping Nice-to-haves inside the Must meter',
      'Counting concierge days against eng budget',
      'Cutting a landing promise without rationale',
    ],
    successMetric: 'Must-Have software ≤ budget; Pri/Sev set',
    visual: {
      type: 'process_steps',
      ariaLabel: 'Refine steps',
      caption: 'Pri/Sev → Meter → Lock',
      steps: [
        { id: 'pri', title: 'Pri / Sev', blurb: 'P0–P2 + severity' },
        { id: 'met', title: 'Meter', blurb: 'Days + credits' },
        { id: 'lock', title: 'Lock', blurb: 'Within budget' },
      ],
    },
  },
  prd: {
    title: 'Final PRD',
    whyItMatters:
      'One decision per page: set release goals, approve the feature list, then lock a readable PRD (markdown on the outcome report only).',
    methodName: 'Goals → Approve features → Lock',
    methodBlurb:
      'Carry forward approved journeys and shortlisted/refined features. Soft Launch unlocks after lock; IDE Start build stays explicit.',
    example: 'Release v1.0 · beachhead ICPs · Must-Have FEATs · activation telemetry events.',
    pitfalls: [
      'Locking over budget',
      'Skipping release goals',
      'Missing landing-promise coverage',
    ],
    successMetric: 'Phase_7_1_Mvp_Scoping_Artifact locked',
    visual: {
      type: 'process_steps',
      ariaLabel: 'Final PRD lock steps',
      caption: 'Release goals → Approve features → Lock → Report',
      steps: [
        { id: 'goals', title: 'Release goals', blurb: 'Activation · non-goals' },
        { id: 'feat', title: 'Approve features', blurb: 'Master table' },
        { id: 'lock', title: 'Lock', blurb: 'Readable report + markdown' },
      ],
    },
  },
};

export const mvpCopy = {
  pageTitle: 'MVP Scoping & Scope Reduction',
  progressChip: (n: number, total: number) => `MVP Scoping · Section ${n} of ${total}`,
  generate: 'Prefill with AI',
  generating: 'Prefilling…',
  continueToPathway: 'Continue to pathway',
  continueToProcess: 'Continue to process',
  continueToQuestionnaire: 'Continue to calibrate',
  backToPathway: 'Back to pathway',
  backToExplainer: 'Back to explainer',
  save: 'Save draft',
  lockSection: 'Lock section',
  lockPhase: 'Lock Final PRD',
  editFeatures: 'Edit features',
  doneEditingFeatures: 'Done editing',
  addFeature: 'Add feature',
  removeFeature: 'Remove',
  addJourney: 'Add user journey',
  removeJourney: 'Remove journey',
  addJourneyStep: 'Add step',
  emptyFeaturesHint: 'No features yet — Prefill with AI, or add a row manually.',
  emptyJourneysHint: 'No journeys yet — Prefill with AI, or add a journey and fill it in manually.',
  viewMarkdown: 'View markdown',
  hideMarkdown: 'Hide markdown',
  overBudget: 'Must-Have software exceeds the credit/day budget. Cut or Concierge before locking.',
  crHighWarn:
    'No CR_High pass arm in Phase 6 — you can still scope, but treat Soft Launch as higher risk.',
  prefillHint:
    'Prefill from Phase 4–6 evidence using your selected pathway. Each page has one job — follow the call to action at the top.',
  continueToShortlist: 'Continue to shortlist',
  continueToApproveFeatures: 'Continue to approve features',
  continueToSection: (label: string) => `Continue to ${label}`,
  enableWoz: 'Enable Wizard-of-Oz / Concierge',
  enableWozHint:
    'Show a Mode column so you can mark rows as concierge or hybrid. That cuts eng days on the meter (hybrid 50%, concierge 0) without dropping the customer promise.',
  bypassLandingPromiseCheck:
    'Bypass landing-page promise coverage check (temporary)',
  bypassLandingPromiseCheckHint:
    'Allows Final PRD lock when Must-Have features are missing landing-claim upstreamIds. Remove once Refine/Candidates keep promise links.',
} as const;
