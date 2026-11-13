/**
 * Problem Validation (Phase 4) CMS: section copy, explainers, ids.
 */

export const problemValidationSectionIds = [
  'icp',
  'playbook',
  'board',
  'synthesis',
] as const;
export type ProblemValidationCmsSectionId = (typeof problemValidationSectionIds)[number];

export const problemValidationIds = {
  page: 'launchos-pv-page',
  section: (id: string) => ({
    root: `launchos-pv-${id}`,
    explainer: `launchos-pv-${id}-explainer`,
    form: `launchos-pv-${id}-form`,
    report: `launchos-pv-${id}-report`,
    error: `launchos-pv-${id}-error`,
    back: `launchos-pv-${id}-back`,
    continue: `launchos-pv-${id}-continue`,
    visual: `launchos-pv-${id}-visual`,
    field: (fieldId: string) => `launchos-pv-${id}-${fieldId}`,
    fieldLabel: (fieldId: string) => `launchos-pv-${id}-${fieldId}-label`,
  }),
  stepper: {
    root: 'launchos-pv-stepper',
    step: (id: string) => `launchos-pv-step-${id}`,
  },
} as const;

export const problemValidationStepper = {
  title: 'Problem Validation',
  description:
    'Phase 4: lock ICP experiments, draft Mom Test discovery playbooks, run the Validation Board with interview evidence, and pass the JTBD exit gate.',
  sections: [
    { id: 'icp', label: 'ICP Segments' },
    { id: 'playbook', label: 'Discovery Playbook' },
    { id: 'board', label: 'Validation Board' },
    { id: 'synthesis', label: 'JTBD Exit Gate' },
  ],
} as const;

export const problemValidationExplainers: Record<
  ProblemValidationCmsSectionId,
  {
    title: string;
    whyItMatters: string;
    methodName: string;
    methodBlurb: string;
    example: string;
    pitfalls: string[];
    successMetric?: string;
    visual: {
      type:
        | 'matrix_2x2'
        | 'radar_5'
        | 'ikigai'
        | 'flow_horizontal'
        | 'process_steps'
        | 'mom_test_rules'
        | 'none';
      ariaLabel: string;
      caption: string;
      steps?: Array<{ id: string; title: string; blurb?: string }>;
      rules?: Array<{ id: string; title: string; blurb: string }>;
      quadrants?: Array<{ id: string; title: string; blurb?: string }>;
      xLabel?: string;
      yLabel?: string;
      highlightQuadrantId?: string;
    };
  }
> = {
  icp: {
    title: 'ICP Hypothesis Builder',
    whyItMatters:
      'Vague demographics fail discovery. Every ICP needs a one-line sales definition, precision filters, buying-center payer mapping, observable prior behavior, and a falsifiable H1/H0 before you spend interview quota.',
    methodName: 'Personas → Top 5 → ICP hypotheses',
    methodBlurb:
      'Generate six ICP personas (strict definition, looking-for, trigger, solution hook, firmographics, buying center, prior behavior). Rank Top 5 with quotas, then generate an ICP hypothesis card (persona background, measurable effect, core assumption, H1/H0, methodology, fatal risks) for each selected segment.',
    example:
      'Lock Mid-Market Asset Managers as E1 with a one-line definition a BD rep can recite, then generate H1/H0 before outreach.',
    pitfalls: [
      'Job titles without a one-line definition or observable prior behavior.',
      'Locking Top 5 without generating ICP hypotheses first.',
      'Putting all interviews into warm network contacts.',
    ],
    successMetric: 'Locked Stage_4_1 with Top 5 personas + ICP hypotheses + quotas.',
    visual: {
      type: 'process_steps',
      ariaLabel: 'ICP definition steps from strict definition to H1 H0',
      caption: 'Strict ICP → filters & payer → prior behavior → falsifiable H1/H0.',
      steps: [
        { id: 'define', title: 'Strict ICP', blurb: 'One-line sales definition' },
        { id: 'filters', title: 'Filters & payer', blurb: 'Firmographics + buying center' },
        { id: 'behavior', title: 'Prior behavior', blurb: 'Observable actions only' },
        { id: 'hypothesis', title: 'H1 / H0', blurb: 'Falsifiable experiment card' },
      ],
    },
  },
  playbook: {
    title: 'Customer Discovery Playbook',
    whyItMatters:
      'Mom Test interviews are the product of discovery — not a nice-to-have. Outreach must book research calls without pitching; interview scripts must force past behavior, hard anchors, and evidence checklists.',
    methodName: 'Two-step: Outreach plan → Mom Test scripts',
    methodBlurb:
      'Step 1 drafts outreach method/channels, conversion targets, and customized messaging per ICP. Step 2 drafts Mom Test questions (current behaviors & past pain), success measurement, and an evidence checklist. Keep founder talk ≤35%, never ask “would you buy,” and require notes/transcript before a pass counts.',
    example:
      'E1 gets email + LinkedIn research outreach targeting booked Mom Test calls, then a five-question past-behavior script with $/hrs evidence checklist.',
    pitfalls: [
      'Asking “Would you buy…” or pitching the solution in outreach or interviews.',
      'Skipping source notes/transcript — interviews without source cannot pass.',
      'Talking more than ~35% of the call.',
      'Accepting compliments or hypotheticals as evidence.',
    ],
    successMetric: 'Locked Stage_4_2 with outreach + Mom Test plans for E1–E5.',
    visual: {
      type: 'mom_test_rules',
      ariaLabel: 'Mom Test interview rules to keep in mind',
      caption: 'Rules for every Mom Test interview — source required, past behavior only.',
      rules: [
        {
          id: 'past',
          title: 'Past behavior only',
          blurb: 'Ask what they did last time — never “would you buy?”',
        },
        {
          id: 'talk',
          title: 'Talk ≤ 35%',
          blurb: 'Founder listens; pitch leakage fails the interview',
        },
        {
          id: 'anchor',
          title: 'Hard anchors',
          blurb: 'Capture $ / hrs / named tool failure on every pass',
        },
        {
          id: 'source',
          title: 'Source required',
          blurb: 'Notes or transcript must exist before a pass counts',
        },
      ],
    },
  },
  board: {
    title: 'Validation Board',
    whyItMatters:
      'Discovery must be managed like a pipeline. Draft what each experiment discovers, track funnel metrics, and log every interview as a collapsible evidence row with Mom Test fields.',
    methodName: 'Experiment cards + funnel tracking + collapsible interviews',
    methodBlurb:
      'For each Exp: name what’s being discovered, goals, and what’s being tested. Track outreach volume, open/reply/show rates, Mom Test pass %, strong ICP fit, hard costs, artifacts, false positives, and pilot opt-ins. Each interview collapses to alias · Exp · summary · pass — expand for full Mom Test evidence.',
    example:
      'Upload a call summary → extract proposes past action + $400/lease cost → founder confirms → row passes Mom Test gate.',
    pitfalls: [
      'Counting interviews without notes or transcripts.',
      'Force-passing biased or pitch-heavy calls.',
    ],
    successMetric: 'Validation Board with confirmed evidence rows and quality rollups.',
    visual: {
      type: 'process_steps',
      ariaLabel: 'Validation Board flow from experiment draft to evidence',
      caption: 'Draft experiment → track funnel → upload/extract → confirm Mom Test row.',
      steps: [
        { id: 'draft', title: 'Draft Exp', blurb: 'Discover / goals / tested' },
        { id: 'track', title: 'Track funnel', blurb: 'Open · reply · book · show' },
        { id: 'extract', title: 'Extract', blurb: 'Upload → Mom Test draft' },
        { id: 'confirm', title: 'Confirm', blurb: 'Checklist → pass/fail' },
      ],
    },
  },
  synthesis: {
    title: 'Status-Quo / JTBD Exit Gate',
    whyItMatters:
      'Customers fire an existing workaround to hire progress. Map alternatives, isolate ≥3 universal frictions with switching triggers, and hard-gate Phase 5 unlock.',
    methodName: 'JTBD progress map + Four Forces + stage gate',
    methodBlurb:
      'Synthesize passed interviews into status-quo alternatives and friction points. Pass only when interview volume, out-of-network share, pain confirmation, frictions, economic pain, and ≥3 workflow artifacts clear thresholds.',
    example:
      'Quality-gated interviews clear the floor, cold share >50%, three frictions → unlock Lean Canvas.',
    pitfalls: [
      'Unlocking Phase 5 on warm-network compliments alone.',
      'Skipping friction mapping after a handful of calls.',
    ],
    successMetric: 'Locked Phase_4_Problem_Validation_Master_Artifact → Hypothesis unlock.',
    visual: {
      type: 'process_steps',
      ariaLabel: 'Evidence into JTBD map into Phase 5 unlock',
      caption: 'Passed evidence → JTBD frictions → Phase 5 Hypothesis unlock.',
      steps: [
        { id: 'evidence', title: 'Passed evidence', blurb: 'Mom Test corpus' },
        { id: 'jtbd', title: 'JTBD map', blurb: 'Alternatives + frictions' },
        { id: 'forces', title: 'Four Forces', blurb: 'Push / Pull / Anxiety / Habit' },
        { id: 'unlock', title: 'Phase 5', blurb: 'Hypothesis unlock' },
      ],
    },
  },
};

export const problemValidationCopy = {
  saveDraftLabel: 'Save draft',
  continueLabel: 'Continue',
  lockIcpLabel: 'Lock Top 5 ICP segments',
  proceedToPlaybook: 'Continue to Discovery Playbook',
  proceedToBoard: 'Continue to Validation Board',
  proceedToSynthesis: 'Continue to JTBD Exit Gate',
  proceedToHypothesis: 'Proceed to Hypothesis →',
  lockPlaybookLabel: 'Lock discovery playbook',
  lockBoardLabel: 'Lock Validation Board',
  lockPhase4Label: 'Lock Phase 4 & unlock Hypothesis',
  generatingLabel: 'Generating content…',
  icpHelp:
    'Generate six ICP personas, rank Top 5 with quotas, then generate ICP hypotheses for the selected segments before locking.',
  icpGeneratePersonas: 'Generate ICP personas',
  icpRegeneratePersonas: 'Regenerate personas',
  icpGenerateHypotheses: 'Generate ICP hypotheses for Top 5',
  icpRegenerateHypotheses: 'Regenerate hypotheses',
  icpLegacyDraftWarn:
    'This ICP draft is from an older format — some persona fields are blank. Click Regenerate personas (or Reset phase) to refill all fields.',
  playbookHelp:
    'Step 1: outreach plan & methodology per ICP. Step 2: Mom Test questions, success measurement, and evidence checklist.',
  playbookGenerateOutreach: 'Generate outreach plans',
  playbookRegenerateOutreach: 'Regenerate outreach',
  playbookGenerateMomTest: 'Generate Mom Test scripts',
  playbookRegenerateMomTest: 'Regenerate Mom Test scripts',
  boardHelp:
    'Draft what each experiment discovers, track funnel metrics, and log interviews as collapsible Mom Test evidence rows. Every interview requires notes/transcript.',
  boardPasteLabel: 'Paste notes / transcript / summary',
  boardUploadLabel: 'Upload notes or transcript file',
  boardUploadHint: 'Accepted: .txt, .md, .vtt, .docx, .pdf. If parse fails, paste the text instead.',
  boardParseFailCta: 'Could not extract text from that file. Paste the notes or transcript below.',
  boardExtractLabel: 'Extract Mom Test evidence',
  boardConfirmEvidenceLabel: 'Confirm evidence row',
  synthesisHelp:
    'Confirm status-quo alternatives and ≥3 universal friction points, then pass the hard exit gate.',
  synthesisGenerateLabel: 'Generate JTBD draft',
  synthesisRegenerateLabel: 'Regenerate JTBD draft',
  artifactRecommendLabel: 'Secure at least 3 workflow artifacts (spreadsheet / PRD / invoice) across passed interviews — required to lock Phase 4.',
  killPivotReallocateHint: 'Killing an experiment auto-reallocates remaining interview quota to active segments.',
  funnelChartAria: 'Outreach funnel open reply and book rates by experiment',
  funnelChartCaption: 'Derived from founder-entered funnel counts (messages, opens, replies, booked).',
  qualityChartAria: 'Mom Test pass rate out-of-network share and strong pain percent',
  qualityChartCaption: 'Pass rate among logged interviews; OON and strong pain among passed only.',
  beachheadChartAria: 'Strong ICP pain confirmation percent by experiment',
  beachheadChartCaption: 'Share of Mom Test–passed interviews tagged strong ICP fit.',
} as const;
