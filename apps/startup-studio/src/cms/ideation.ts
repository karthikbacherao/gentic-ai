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
      type: 'matrix_2x2' | 'radar_5' | 'ikigai' | 'flow_horizontal' | 'none';
      ariaLabel: string;
      caption: string;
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
      type: 'flow_horizontal',
      ariaLabel: 'Phase 1 inherit into Opportunity Search Grid',
      caption: 'Phase 1 master → Opportunity Search Grid → locked boundary.',
    },
  },
  framework: {
    title: 'Framework Selection',
    whyItMatters:
      'Unconstrained brainstorming produces solution theater. One activated pathway focuses discovery on a thesis that matches your founder edge.',
    methodName: 'Five ideation pathways + agent recommendation',
    methodBlurb:
      'Review the library (thesis, mental model, benchmark). The workspace recommends a primary pathway from Phase 1 — you may override.',
    example:
      'A Deep Domain Expert with ops pain selects Unbundling & JTBD; a Tech Pioneer leans Tech Shift Arbitrage.',
    pitfalls: ['Forcing a trendy framework that ignores your domain tenure.'],
    successMetric: 'Locked framework selection with activated prompt engine.',
    visual: {
      type: 'none',
      ariaLabel: 'Framework pathway library',
      caption: 'Five pathway cards with agent recommendation badge.',
    },
  },
  discovery: {
    title: 'Guided Discovery',
    whyItMatters:
      'N=1 employer bias and solution-first pitching kill early signal. Dual-track discovery pairs field work with an automated research agent.',
    methodName: 'Field tasks + ResearchProvider suite',
    methodBlurb:
      'Answer kickstart probes, log field audits / peer pain, optionally run market research, and add capped freeform ideas into a raw backlog.',
    example:
      'Founder logs three spreadsheet pains, runs a standard research job, and merges cited opportunities into the backlog.',
    pitfalls: [
      'Skipping field notes and trusting only agent output.',
      'Asking leading “would you buy” questions instead of past-behavior probes.',
    ],
    successMetric: 'Raw Problem Backlog with source provenance.',
    visual: {
      type: 'flow_horizontal',
      ariaLabel: 'Field work and research agent converging into backlog',
      caption: 'Field ‖ Agent → Raw Problem Backlog.',
    },
  },
  triage: {
    title: 'Quantitative Triage',
    whyItMatters:
      'Not every painful idea is a venture. Multi-vector triage ranks candidates without exposing proprietary weight calibration.',
    methodName: 'Pain · Frequency · WTP/ACV · Founder fit',
    methodBlurb:
      'Review ranked outcomes and shortlist 1–3 candidates for hypothesis matrices.',
    example: 'Top composite ideas with recurring ops pain and budget signals stay eligible; low-WTP rows disqualify.',
    pitfalls: ['Shortlisting every idea instead of forcing focus.'],
    successMetric: 'Locked triage artifact with 1–3 shortlisted idea ids.',
    visual: {
      type: 'none',
      ariaLabel: 'Rank chart placeholder',
      caption: 'Composite rank bars and scored table (no weight %).',
    },
  },
  hypotheses: {
    title: 'Hypothesis Gateway',
    whyItMatters:
      'Vague UVPs fail validation. Each shortlisted idea needs a falsifiable problem/solution matrix before Phase 3 interviews.',
    methodName: 'Problem/solution matrices + Phase 2 lock',
    methodBlurb:
      'Complete ICP, quantified pain, status quo, mechanism, UVP, and ACV for each shortlist item. Lock Phase 2 to unlock Validation.',
    example: 'Two hypotheses lock with interview target 3 (or higher if Founder Fit bumped it).',
    pitfalls: ['Writing feature lists instead of falsifiable pain statements.'],
    successMetric: 'Locked Phase_2_Master_Memory_Artifact + Validation unlock.',
    visual: {
      type: 'none',
      ariaLabel: 'Empty problem solution matrix template',
      caption: 'Matrix fields per shortlisted candidate → Phase 3 gateway.',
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
  },
  schlep_blindness: {
    id: 'schlep_blindness',
    title: 'Schlep Blindness',
    thesis: 'Pursue messy, high-friction ops work that competent founders avoid.',
    mentalModel: 'Paul Graham schlep blindness — hard unglamorous problems hide WTP.',
    benchmark: 'Manual ops intensity + willingness to pay for removal of schlep.',
    promptEngineId: 'engine_schlep_blindness',
  },
  tech_shift: {
    id: 'tech_shift',
    title: 'Tech Shift Arbitrage',
    thesis: 'Exploit a new capability curve (models, infra, distribution) that obsolete prior solutions.',
    mentalModel: 'NFX tech-shift / paradigm arbitrage.',
    benchmark: 'Clear before/after capability delta tied to buyer workflow.',
    promptEngineId: 'engine_tech_shift',
  },
  regulatory_shift: {
    id: 'regulatory_shift',
    title: 'Regulatory Shift',
    thesis: 'Deadlines, mandates, and compliance regimes create forced demand.',
    mentalModel: 'Sequoia-style regulatory thesis — calendars create buyers.',
    benchmark: 'Dated mandate + incomplete incumbent compliance tooling.',
    promptEngineId: 'engine_regulatory_shift',
  },
  value_chain_friction: {
    id: 'value_chain_friction',
    title: 'Value-Chain Friction',
    thesis: 'Multi-party handoffs leak time, trust, or margin across the chain.',
    mentalModel: 'Lean value-chain friction mapping.',
    benchmark: 'Handoff latency / dispute rate / reconciliation cost.',
    promptEngineId: 'engine_value_chain_friction',
  },
} as const;

export const ideationCopy = {
  boundaryConfirm: 'Confirm & lock search boundary',
  frameworkSelect: 'Lock framework pathway',
  discoveryRunResearch: 'Run research suite',
  discoveryPlanningSwitch: 'Collaborative planning',
  discoveryAddIdea: 'Add freeform idea',
  triageShortlist: 'Lock shortlist',
  hypothesesLock: 'Lock Phase 2 & unlock Validation',
  researchMayTakeMinutes: 'Research may take several minutes. You can leave this page and return.',
  freeformCapHint: 'Up to 5 freeform ideas outside field/agent tracks.',
  interviewTargetLabel: 'Validation interview target',
  unlockedToolsPlaceholder: ['Interview planner', 'Insight notebook', 'Evidence locker'],
} as const;
