/**
 * Ideation (Phase 2) CMS: section copy, explainers, framework library, ids.
 */

export const ideationSectionIds = [
  'boundary',
  'framework',
  'discovery',
  'triage',
  'hypotheses',
] as const;
export type IdeationCmsSectionId = (typeof ideationSectionIds)[number];

export const ideationIds = {
  page: 'launchos-id-page',
  section: (id: string) => ({
    root: `launchos-id-${id}`,
    explainer: `launchos-id-${id}-explainer`,
    form: `launchos-id-${id}-form`,
    diagnosis: `launchos-id-${id}-diagnosis`,
    report: `launchos-id-${id}-report`,
    error: `launchos-id-${id}-error`,
    back: `launchos-id-${id}-back`,
    continue: `launchos-id-${id}-continue`,
    visual: `launchos-id-${id}-visual`,
    field: (fieldId: string) => `launchos-id-${id}-${fieldId}`,
    fieldLabel: (fieldId: string) => `launchos-id-${id}-${fieldId}-label`,
  }),
  stepper: {
    root: 'launchos-id-stepper',
    step: (id: string) => `launchos-id-step-${id}`,
  },
} as const;

export const ideationStepper = {
  title: 'Ideation & Problem Discovery',
  description:
    'Phase 2: lock a search boundary, pick an ideation pathway, build a problem backlog, triage, and converge on falsifiable hypotheses.',
  sections: [
    { id: 'boundary', label: 'Search Boundary' },
    { id: 'framework', label: 'Frameworks' },
    { id: 'discovery', label: 'Discovery' },
    { id: 'triage', label: 'Triage' },
    { id: 'hypotheses', label: 'Hypotheses' },
  ],
} as const;

export const ideationExplainers: Record<
  IdeationCmsSectionId,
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
    };
  }
> = {
  boundary: {
    title: 'Search Boundary',
    whyItMatters:
      'Most founders fail by chasing tarpit ideas outside a constrained search. Phase 1 already produced your domain anchors — Ideation starts by locking them as non-negotiable search parameters.',
    methodName: 'Opportunity Search Grid',
    methodBlurb:
      'Confirm the vertical, buyer class, ACV floor, allowed models, build bound, and disqualified categories inherited from Founder Fit.',
    example:
      'A mid-market PropTech founder locks ≥ $10k ACV, B2B SaaS only, 45-day MVP bound, and disqualifies consumer B2C.',
    pitfalls: [
      'Re-opening every Phase 1 survey question instead of confirming the grid.',
      'Softening the ACV floor to chase low-willingness buyers.',
    ],
    successMetric: 'Locked Ideation_Boundary_Spec with search_boundary_unlocked.',
    visual: {
      type: 'process_steps',
      ariaLabel: 'Phase 1 inherit into Opportunity Search Grid then lock',
      caption: 'Phase 1 master → Opportunity Search Grid → locked boundary.',
      steps: [
        { id: 'inherit', title: 'Inherit Phase 1', blurb: 'Domain · edge · constraints' },
        { id: 'grid', title: 'Search grid', blurb: 'Vertical · buyer · ACV' },
        { id: 'models', title: 'Allowed models', blurb: 'Build bound · disqualifiers' },
        { id: 'lock', title: 'Lock boundary', blurb: 'Non-negotiable search params' },
      ],
    },
  },
  framework: {
    title: 'Framework Selection',
    whyItMatters:
      'Unconstrained brainstorming produces solution theater. One activated pathway focuses discovery on a thesis that matches your founder edge, problem space, and business model.',
    methodName: 'Five ideation pathways + agent recommendation',
    methodBlurb:
      'Match pathway to how demand appears in your industry: workaround jobs (JTBD), unglamorous ops schlep, a capability curve shift, a dated mandate, or multi-party handoff friction. Hover each option’s help icon for “choose this when…”.',
    example:
      'A Deep Domain Expert with ops pain in FinTech/CRE selects Unbundling & JTBD; a Tech Pioneer with a model/infra delta leans Tech Shift; compliance calendar pressure → Regulatory Shift.',
    pitfalls: [
      'Forcing a trendy framework that ignores your domain tenure.',
      'Picking Tech Shift without a concrete before/after capability delta for the buyer.',
      'Using Value-Chain Friction for a single-team internal tool with no multi-party handoff.',
    ],
    successMetric: 'Locked framework selection with activated prompt engine.',
    visual: {
      type: 'process_steps',
      ariaLabel: 'Framework pathway selection flow',
      caption: 'Browse five pathways → agent recommendation → override or lock.',
      steps: [
        { id: 'library', title: 'Pathway library', blurb: 'Five thesis options' },
        { id: 'recommend', title: 'Agent pick', blurb: 'Matched to founder edge' },
        { id: 'override', title: 'Override OK', blurb: 'You choose the pathway' },
        { id: 'activate', title: 'Activate', blurb: 'Prompt engine unlocked' },
      ],
    },
  },
  discovery: {
    title: 'Guided Discovery',
    whyItMatters:
      'N=1 employer bias and solution-first pitching kill early signal. Discovery starts with founder ideas, stress-tests them through the locked pathway, then only then brings in research agents.',
    methodName: 'Freeform → Framework questionnaire → Refine → Research → Final draft',
    methodBlurb:
      'Capture freeform problem seeds first, answer pathway-specific follow-ups, refine drafts while flagging tarpits and founder pitfalls, run research agents, then lock a data-driven final backlog.',
    example:
      'Founder adds two ops-pain seeds, completes JTBD questionnaire, gets a tarpit flag on a marketplace idea, runs research, and publishes final statements with source tags.',
    pitfalls: [
      'Jumping to research before writing freeform seeds.',
      'Skipping falsification of tarpit / solution-first language.',
      'Asking leading “would you buy” questions instead of past-behavior probes.',
    ],
    successMetric: 'Final data-driven backlog with source provenance and tarpit flags.',
    visual: {
      type: 'process_steps',
      ariaLabel: 'Five-stage guided discovery flow',
      caption: 'Freeform → Questionnaire → Refine → Research → Final ideas.',
      steps: [
        { id: 'freeform', title: 'Freeform seeds', blurb: 'Founder problem drafts' },
        { id: 'questionnaire', title: 'Pathway Qs', blurb: 'Framework follow-ups' },
        { id: 'refine', title: 'Refine', blurb: 'Tarpit / pitfall flags' },
        { id: 'research', title: 'Research', blurb: 'Agents + sources' },
        { id: 'final', title: 'Final backlog', blurb: 'Provenance locked' },
      ],
    },
  },
  triage: {
    title: 'Quantitative Triage',
    whyItMatters:
      'Not every painful idea is a venture. Multi-vector triage ranks candidates without exposing proprietary weight calibration.',
    methodName: 'Pain · Frequency · WTP/ACV · Founder fit',
    methodBlurb:
      'Inspect full-width ranked cards with per-vector score pills (Pain, Frequency, WTP/ACV, Fit) plus composite, then shortlist 1–3 candidates.',
    example: 'Top composite ideas with recurring ops pain and budget signals stay eligible; low-WTP rows disqualify.',
    pitfalls: ['Shortlisting every idea instead of forcing focus.'],
    successMetric: 'Locked triage artifact with 1–3 shortlisted idea ids.',
    visual: {
      type: 'process_steps',
      ariaLabel: 'Triage scoring vectors into shortlist',
      caption: 'Score Pain · Frequency · WTP/ACV · Fit → composite → shortlist 1–3.',
      steps: [
        { id: 'pain', title: 'Pain', blurb: 'Severity signal' },
        { id: 'freq', title: 'Frequency', blurb: 'How often it hits' },
        { id: 'wtp', title: 'WTP / ACV', blurb: 'Budget realism' },
        { id: 'fit', title: 'Founder fit', blurb: 'Edge alignment' },
        { id: 'shortlist', title: 'Shortlist', blurb: 'Lock 1–3 ideas' },
      ],
    },
  },
  hypotheses: {
    title: 'Hypothesis Gateway',
    whyItMatters:
      'Vague UVPs fail validation. Each shortlisted idea needs a falsifiable problem/solution matrix with an explicit pass/fail gate before Phase 3 interviews.',
    methodName: 'Problem/solution matrices + Phase 2 lock',
    methodBlurb:
      'Complete ICP, quantified pain, status quo, mechanism, UVP, ACV, and a quantitative falsification gate for each shortlist item. Lock Phase 2 to unlock Market Research.',
    example:
      'Two hypotheses lock with Pass Gate ≥ 60% of 10 interviews verifying weekly pain, interview target 3 (or higher if Founder Fit bumped it).',
    pitfalls: [
      'Writing feature lists instead of falsifiable pain statements.',
      'Skipping quantitative pass/fail criteria before interviews.',
    ],
    successMetric: 'Locked Phase_2_Master_Memory_Artifact + Market Research unlock.',
    visual: {
      type: 'process_steps',
      ariaLabel: 'Hypothesis matrix into Phase 3 unlock',
      caption: 'Matrix fields → falsification gate → lock Phase 2 → Market Research.',
      steps: [
        { id: 'matrix', title: 'Fill matrix', blurb: 'ICP · pain · status quo' },
        { id: 'uvp', title: 'UVP + ACV', blurb: 'Mechanism · price band' },
        { id: 'gate', title: 'Pass / fail gate', blurb: 'Falsifiable threshold' },
        { id: 'unlock', title: 'Phase 3', blurb: 'Market Research unlock' },
      ],
    },
  },
};

export const ideationFrameworkLibrary = {
  unbundling_jtbd: {
    id: 'unbundling_jtbd',
    title: 'Unbundling & JTBD Workarounds',
    thesis: 'Find jobs customers already hire spreadsheets, agencies, or duct-tape stacks to do.',
    mentalModel: 'JTBD + unbundling of bloated suites into sharper workflow products.',
    benchmark: 'Evidence of recurring workaround spend or hours/week.',
    promptEngineId: 'engine_unbundling_jtbd',
    chooseWhen:
      'Best when buyers already pay (time or cash) for a recurring workflow job inside a bloated suite or spreadsheet stack — common in FinTech ops, PropTech, B2B SaaS admin, and mid-market back-office.',
    avoidWhen:
      'Avoid if there is no observable workaround yet and you are inventing a net-new job from a tech demo.',
  },
  schlep_blindness: {
    id: 'schlep_blindness',
    title: 'Schlep Blindness',
    thesis: 'Pursue messy, high-friction ops work that competent founders avoid.',
    mentalModel: 'Paul Graham schlep blindness — hard unglamorous problems hide WTP.',
    benchmark: 'Manual ops intensity + willingness to pay for removal of schlep.',
    promptEngineId: 'engine_schlep_blindness',
    chooseWhen:
      'Best when the pain is unglamorous ops grind (reconcile, chase, file-swap, compliance drudgery) that insiders treat as “just how it is,” especially in regulated or multi-system industries.',
    avoidWhen:
      'Avoid for glamorous consumer growth plays or pure UX polish without weekly schlep intensity.',
  },
  tech_shift: {
    id: 'tech_shift',
    title: 'Tech Shift Arbitrage',
    thesis: 'Exploit a new capability curve (models, infra, distribution) that obsolete prior solutions.',
    mentalModel: 'NFX tech-shift / paradigm arbitrage.',
    benchmark: 'Clear before/after capability delta tied to buyer workflow.',
    promptEngineId: 'engine_tech_shift',
    chooseWhen:
      'Best when a new model, automation API, or infra curve makes yesterday’s workaround obsolete — and you can name a concrete speed/cost/accuracy delta for a specific buyer workflow.',
    avoidWhen:
      'Avoid if the “AI” story lacks a measurable before/after for a paying workflow owner.',
  },
  regulatory_shift: {
    id: 'regulatory_shift',
    title: 'Regulatory Shift',
    thesis: 'Deadlines, mandates, and compliance regimes create forced demand.',
    mentalModel: 'Sequoia-style regulatory thesis — calendars create buyers.',
    benchmark: 'Dated mandate + incomplete incumbent compliance tooling.',
    promptEngineId: 'engine_regulatory_shift',
    chooseWhen:
      'Best when a dated mandate, exam, or enterprise compliance requirement forces spend on a calendar — FinTech, HealthTech, LegalTech, GovTech, InsurTech.',
    avoidWhen:
      'Avoid when “regulation” is vague marketing language without a deadline or audit artifact buyers must produce.',
  },
  value_chain_friction: {
    id: 'value_chain_friction',
    title: 'Value-Chain Friction',
    thesis: 'Multi-party handoffs leak time, trust, or margin across the chain.',
    mentalModel: 'Lean value-chain friction mapping.',
    benchmark: 'Handoff latency / dispute rate / reconciliation cost.',
    promptEngineId: 'engine_value_chain_friction',
    chooseWhen:
      'Best when pain lives between parties (buyer↔vendor, lender↔borrower, ops↔finance) with disputes, status chasing, or reconciliation breaks — logistics, marketplaces, lending, multi-vendor ops.',
    avoidWhen:
      'Avoid for single-team internal tools with no external handoff or counterparty.',
  },
} as const;

export const discoveryStageMeta = {
  freeform: {
    id: 'freeform',
    label: '1. Freeform seeds',
    title: 'Founder freeform ideas',
    body: 'Capture raw problem seeds from your experience before any agent influence. Stay in pain language, not product features.',
  },
  questionnaire: {
    id: 'questionnaire',
    label: '2. Framework questionnaire',
    title: 'Pathway follow-ups',
    body: 'Answer with past-behavior evidence for your buyer/vertical: who feels the pain weekly, what they already hire as workaround, concrete incidents, and N>1 corroboration — then pathway-specific follow-ups per freeform seed.',
  },
  refine: {
    id: 'refine',
    label: '3. Refine & draft',
    title: 'Initial drafts + early flags',
    body: 'We draft an initial problem statement, mark tarpit patterns, and surface founder pitfalls / framework constraint gaps.',
  },
  research: {
    id: 'research',
    label: '4. Tasks & research',
    title: 'Task table & research agents',
    body: 'Complete framework field tasks (interviews, peer logs, audits) and launch each generated research agent from the task table.',
  },
  final: {
    id: 'final',
    label: '5. Final ideas',
    title: 'Data-driven final backlog',
    body: 'Review the final statements with source tags, tarpit markers, and research enrichment — then lock Discovery.',
  },
} as const;

export const ideationCopy = {
  boundaryConfirm: 'Confirm & lock search boundary',
  frameworkSelect: 'Lock framework pathway',
  discoveryRunResearch: 'Run research suite',
  discoveryLaunchResearchTask: 'Launch agent',
  discoveryPlanningSwitch: 'Collaborative planning',
  discoveryAddIdea: 'Add freeform idea',
  discoveryAdvance: 'Continue discovery',
  discoveryLock: 'Lock discovery backlog',
  discoveryRefine: 'Generate initial drafts',
  discoveryFinalize: 'Draft final ideas',
  triageShortlist: 'Lock shortlist',
  hypothesesLock: 'Lock Phase 2 & unlock Market Research',
  proceedToValidation: 'Proceed to Phase 3: Market Research →',
  proceedToMarketResearch: 'Proceed to Phase 3: Market Research →',
  researchMayTakeMinutes: 'Research may take several minutes. You can leave this page and return.',
  freeformCapHint: 'Start here: up to 5 freeform problem seeds from the founder.',
  interviewTargetLabel: 'Validation interview target (for Phase 4)',
  falsificationGateLabel: 'Falsification gate metric',
  falsificationGateHint:
    'State a quantitative pass/fail threshold before interviews (e.g. Pass Gate: ≥ 60% of 10 interviews verify weekly recurring pain without prompting).',
  falsificationGatePlaceholder:
    'Pass Gate: ≥ 60% of 10 interviews verify weekly recurring pain without prompting',
  unlockedToolsPlaceholder: ['Interview planner', 'Insight notebook', 'Evidence locker'],
} as const;
