/**
 * Pretotyping / Customer Validation (Phase 6) CMS.
 */

export const pretotypingSectionIds = [
  'icp_refinement',
  'landing_experiment',
  'painted_door',
] as const;
export type PretotypingCmsSectionId = (typeof pretotypingSectionIds)[number];

export const pretotypingIds = {
  page: 'launchos-pre-page',
  section: (id: string) => ({
    root: `launchos-pre-${id}`,
    explainer: `launchos-pre-${id}-explainer`,
    form: `launchos-pre-${id}-form`,
    report: `launchos-pre-${id}-report`,
    error: `launchos-pre-${id}-error`,
    back: `launchos-pre-${id}-back`,
    continue: `launchos-pre-${id}-continue`,
    visual: `launchos-pre-${id}-visual`,
    field: (fieldId: string) => `launchos-pre-${id}-${fieldId}`,
    fieldLabel: (fieldId: string) => `launchos-pre-${id}-${fieldId}-label`,
  }),
  stepper: {
    root: 'launchos-pre-stepper',
    step: (id: string) => `launchos-pre-step-${id}`,
  },
} as const;

export const pretotypingStepper = {
  title: 'Customer Validation',
  description:
    'Phase 6: refine 2–3 Final ICPs, lock landing-page experiment methodology, then run painted-door tests before MVP.',
  sections: [
    { id: 'icp_refinement', label: 'ICP Refinement & Final Hypothesis' },
    { id: 'landing_experiment', label: 'Landing Page Experimentation' },
    { id: 'painted_door', label: 'Painted Door Test' },
  ],
} as const;

export const acceleratorFrameworkRows = [
  {
    name: 'Y Combinator',
    principle:
      'Launch for a small number of users with “hair on fire” pain who already spend money or hours on workarounds.',
    directive:
      'Reject ICP rows lacking documented status-quo spend ($ or hrs/week) or verifiable workaround failures.',
  },
  {
    name: 'High-Expectation Customer (HXC) / PMF Engine',
    principle:
      'Target the most discerning buyer who feels the core benefit and influences peers—not every polite curious visitor.',
    directive:
      'Build ICP profiles around discerning champions whose daily workflow matches the core benefit.',
  },
  {
    name: 'Disciplined Entrepreneurship (Aulet)',
    principle:
      'Narrow brainstormed segments to a homogeneous beachhead: Same Product, Same Sales Process, Word of Mouth.',
    directive:
      'Audit every sub-segment for homogeneity and score Aulet’s 8 criteria before Final 2–3 selection.',
  },
  {
    name: 'Customer Archetype & Buying Center (Blank / I-Corps)',
    principle:
      'Separate Economic Buyer, Daily User, Influencer, and Saboteur/Blocker—never collapse them into “founders”.',
    directive: 'Require EB / User / Inf / Blocker tags on every ICP row.',
  },
  {
    name: 'Customer Slicing (Mom Test)',
    principle:
      'Slice until you know specifically who they are and exact channels where to find them.',
    directive:
      'Block umbrella labels (“SMBs”, “early founders”) until watering holes and outbound filters are locked.',
  },
  {
    name: 'Positioning & Pretotyping (Moore / Dunford / Savoia)',
    principle:
      'Dominate a beachhead; share a crisp positioning line; pair falsifiable XYZ with fake-door tests.',
    directive:
      'Enforce an SDR-ready one-line definition and bind every ICP to XYZ with pre-committed kill thresholds.',
  },
] as const;

export const powerPortfolioRows = [
  { k: 'K = 1', visitors: '500', power: '99.9%', rule: 'Highest precision; single-point confirmation risk' },
  { k: 'K = 2', visitors: '250', power: '97.6%', rule: 'Ideal for ~250–350 total visitors' },
  { k: 'K = 3', visitors: '167', power: '92.6%', rule: 'Recommended cap under a ~500-visitor sprint' },
  { k: 'K = 6', visitors: '83', power: '77.3%', rule: 'Underpowered — do not split this far' },
  { k: 'K = 9', visitors: '56', power: '67.0%', rule: 'Error band spans Fail and Pass gates' },
] as const;

export const pretotypingExplainers: Record<
  PretotypingCmsSectionId,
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
  icp_refinement: {
    title: 'ICP Refinement & Final Hypothesis',
    whyItMatters:
      'Phase 4 gave you discovery ICPs. Phase 6 needs 2–3 laser beachheads with SDR-ready definitions so each landing page tests one buyer—not a blended average.',
    methodName: 'Accelerator high-signal ICP design',
    methodBlurb:
      'YC hair-on-fire buyers, HXC discernment, Aulet beachhead scoring, Blank buying centers, Mom Test slicing, and Savoia XYZ kill gates—applied interactively, not as a static persona dump.',
    example:
      'Weak: “SMBs that want AI.” Strong: a ≤45-word one-liner with role, firmographics, observable stack/spend, trigger, and exclusion an outside SDR can apply in 30 seconds.',
    pitfalls: [
      'Keeping psychographics (“ambitious”, “fears peers…”) instead of observable behaviors',
      'Testing 6–9 landing pages on a 500-visitor budget (underpowered)',
      'Mixing B2B and B2C (or incompatible CTAs) onto one generic page',
    ],
    successMetric: 'Locked Format B (K=2–3) + Final ICP Hypothesis table.',
    visual: {
      type: 'process_steps',
      ariaLabel: 'ICP refinement steps',
      caption: 'Interactive refine → 2–3 finals → hypotheses',
      steps: [
        { id: 'matrix', title: 'Matrix', blurb: '6–9 Format A rows' },
        { id: 'refine', title: 'Refine', blurb: 'SDR + selection/elimination' },
        { id: 'score', title: 'Score', blurb: 'Aulet shortlist' },
        { id: 'final', title: 'Final K', blurb: 'Lock 2–3' },
        { id: 'hyp', title: 'Hypotheses', blurb: 'XYZ per finalist' },
      ],
    },
  },
  landing_experiment: {
    title: 'Landing Page Experimentation',
    whyItMatters:
      'Before you generate pages or spend on ads, lock a falsifiable experiment plan: one arm per Final ICP, sample size, Pass/Iterate/Fail, and anti-vanity surveys.',
    methodName: 'Dedicated routes vs DTR + binomial power',
    methodBlurb:
      'Use DTR only when product, price, and CTA are identical. Otherwise isolate routes. Plan CR_High (3-question survey / unique visitors)—not clicks alone.',
    example:
      'EXP-01A.1 → /devtools, N≥123, Pass ≥12% signup & ≥7% CR_High, linked to Top RAT, Beta Waitlist framing.',
    pitfalls: [
      'Blending multiple ICP IDs onto one generic landing page',
      'Omitting Fail <6% kill gates',
      'Treating button clicks as validated demand',
    ],
    successMetric: 'Locked Stage 6.2 experiment playbook (no deploy required).',
    visual: {
      type: 'process_steps',
      ariaLabel: 'Landing experiment steps',
      caption: 'Draft → refine → lock methodology',
      steps: [
        { id: 'draft', title: 'Draft', blurb: 'One EXP per ICP' },
        { id: 'refine', title: 'Refine', blurb: 'Hooks, N, gates' },
        { id: 'lock', title: 'Lock', blurb: 'Playbook tables' },
      ],
    },
  },
  painted_door: {
    title: 'Painted Door Test',
    whyItMatters:
      'Approve experiment copy, publish a measurement-ready landing via Studio, track CR_High with charts and tables, then lock Phase 6 to unlock MVP.',
    methodName: 'Savoia pretotyping / YC fake-it',
    methodBlurb:
      'Approve messaging first, publish a Beta Waitlist page, then measure real signups and survey completion—not clicks alone. Meet your sample size, log a few follow-ups, then unlock MVP.',
    example:
      'Approve headline and CTA → publish the page → share the URL → Pass when signup ≥12% and survey completion (CR_High) ≥7%.',
    pitfalls: [
      'Deploying before copy approval',
      'Treating CTA clicks as demand',
      'Skipping qualitative follow-ups',
    ],
    successMetric: 'Phase 6 master lock → MVP unlock (IDE stays locked).',
    visual: {
      type: 'process_steps',
      ariaLabel: 'Painted door steps',
      caption: 'Copy → build → measure → gate',
      steps: [
        { id: 'copy', title: 'Copy', blurb: 'Generate & approve' },
        { id: 'page', title: 'Build', blurb: 'Studio publish' },
        { id: 'measure', title: 'Measure', blurb: 'Charts + CR_High' },
        { id: 'gate', title: 'Gate', blurb: 'Unlock MVP' },
      ],
    },
  },
};

export const pretotypingCopy = {
  saveDraftLabel: 'Save draft',
  continueLabel: 'Continue',
  generateLabel: 'Prefill from previous phases',
  generateHypothesesLabel: 'Generate Final ICP Hypotheses',
  generateExperimentsLabel: 'Draft experiment playbook',
  lockStage61Label: 'Lock Final ICPs & Hypotheses',
  lockStage62Label: 'Lock Landing Experiment Playbook',
  proceedToLandingExperiment: 'Continue to Landing Page Experimentation',
  proceedToPaintedDoor: 'Continue to Painted Door Test',
  generateCopyLabel: 'Generate landing copy',
  approveCopyLabel: 'Approve copy',
  buildLandingLabel: 'Publish landing page',
  lockPhase6Label: 'Lock Phase 6 & unlock MVP',
  saveMeasureLabel: 'Save measure draft',
  viewMeasurementsLabel: 'View measurements',
  continueToOutcomeLabel: 'Continue to outcome',
  paintedDoorCopyHelp:
    'Draft the headline, CTA, waitlist framing, and survey questions for each experiment. Approve when the messaging feels right — publish comes next.',
  paintedDoorBuildHelp:
    'Publish your approved copy as a live Beta Waitlist page (one path per ICP). Share the URL to start collecting visitors.',
  paintedDoorPublishedNext:
    'Your page is live. Open measurements to track signups and survey completion, or continue to the outcome summary.',
  paintedDoorMeasureHelp:
    'Track visitors → signup → survey completion per experiment. Hit your sample size (or use demo bypass), log at least 3 follow-up conversations, then lock Phase 6.',
  paintedDoorEmptyCopy: 'Generate copy to edit headlines, CTAs, and FAQ for each experiment.',
  paintedDoorNoDeploy: 'No landing published yet — approve your copy, then publish.',
  paintedDoorEmptyFunnel: 'No visitors yet — share your landing URL, then refresh.',
  sampleGateBypassLabel: 'Demo bypass: allow lock without full sample size / 3 follow-ups',
  trafficAckLabel:
    'I understand each Final ICP arm needs roughly 93–123 unique visitors for 80% power on 12% vs 6%, so we keep K ≤ 3.',
  icpHelp:
    'Use Continue to move through Matrix → Refine → Scoring → Final K → Hypotheses. After lock, all five steps stay clickable for review.',
  refineStepHelp:
    'Tighten each row into an SDR-ready definition. Selection Criteria and Elimination Criteria are optional here (prefilled when available)—edit them so Include and Exclude rules stay mutually exclusive and measurable.',
  selectionCriteriaExamples: [
    'Entity registered <6 months; bootstrapped / pre-revenue',
    'Active paid workaround spend (e.g. hosting, agency quote, SaaS tool) in the last 30 days',
    'Exact channel match (named Slack, subreddit, or LinkedIn boolean) where they can be reached',
  ],
  eliminationCriteriaExamples: [
    'External VC raised or already has paying customers for this workflow',
    'In-house replacement already live (CTO / ops owner built it)',
    'Outside geo, tenure, or capital bounds in the one-line definition',
  ],
  experimentHelp:
    'Prefill a playbook from your Final ICPs and Top 3 RATs, refine routes/messaging/gates, then save to view readable tables. Deploy happens in Painted Door.',
} as const;
