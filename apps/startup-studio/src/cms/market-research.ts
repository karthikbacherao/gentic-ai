/**
 * Market Research & Sizing (Phase 3) CMS: section copy, explainers, ids.
 */

export const marketResearchSectionIds = [
  'scope',
  'secondary',
  'sufficiency',
  'sizing',
] as const;
export type MarketResearchCmsSectionId = (typeof marketResearchSectionIds)[number];

export const marketResearchIds = {
  page: 'launchos-mr-page',
  section: (id: string) => ({
    root: `launchos-mr-${id}`,
    explainer: `launchos-mr-${id}-explainer`,
    form: `launchos-mr-${id}-form`,
    diagnosis: `launchos-mr-${id}-diagnosis`,
    report: `launchos-mr-${id}-report`,
    error: `launchos-mr-${id}-error`,
    back: `launchos-mr-${id}-back`,
    continue: `launchos-mr-${id}-continue`,
    visual: `launchos-mr-${id}-visual`,
    field: (fieldId: string) => `launchos-mr-${id}-${fieldId}`,
    fieldLabel: (fieldId: string) => `launchos-mr-${id}-${fieldId}-label`,
  }),
  stepper: {
    root: 'launchos-mr-stepper',
    step: (id: string) => `launchos-mr-step-${id}`,
  },
} as const;

export const marketResearchStepper = {
  title: 'Market Research & Sizing',
  description:
    'Phase 3: lock research scope, run dual-track secondary research, close sizing gaps, and lock TAM/SAM/SOM with an MVP decision report.',
  sections: [
    { id: 'scope', label: 'Research Scope' },
    { id: 'secondary', label: 'Secondary Research' },
    { id: 'sufficiency', label: 'Sufficiency Gate' },
    { id: 'sizing', label: 'Sizing Report' },
  ],
} as const;

export const marketResearchExplainers: Record<
  MarketResearchCmsSectionId,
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
  scope: {
    title: 'Research Scope',
    whyItMatters:
      'Market research without hard boundary constraints produces inflated, generic statistics. Lock venture archetype, geo, ACV, and the primary hypothesis before querying external data.',
    methodName: 'Context ingestion + geo-adaptive source pack',
    methodBlurb:
      'Confirm Phase 1 + Phase 2 inheritance: primary market region, ACV floor, runway, validation budget, and queued Quant/Qual queries (open/geo sources first for sizing).',
    example:
      'An India bootstrapped founder locks MCA/MoSPI/RBI source pack, $12k ACV, and primary hypothesis HYP-1 before agents run.',
    pitfalls: [
      'Leading with paywalled Gartner numbers for niche regional TAM.',
      'Re-running Founder Fit / Ideation surveys instead of confirming the brief.',
    ],
    successMetric: 'Locked Stage_1_Research_Scope_Brief (typed JSON).',
    visual: {
      type: 'process_steps',
      ariaLabel: 'Research scope steps from inherited context to queued queries',
      caption: 'Inherit Phase 1–2 → lock geo/ACV/hypothesis → pick open source pack → queue Quant/Qual.',
      steps: [
        { id: 'inherit', title: 'Inherit context', blurb: 'Phase 1 + Phase 2 facts' },
        { id: 'constrain', title: 'Lock constraints', blurb: 'Geo · ACV · runway' },
        { id: 'sources', title: 'Source pack', blurb: 'Open / geo-first data' },
        { id: 'queue', title: 'Queue queries', blurb: 'Quant + Qual agents' },
      ],
    },
  },
  secondary: {
    title: 'Dual-Track Secondary Research',
    whyItMatters:
      'Quantitative sizing proves how big and how fast; qualitative analysis proves why buyers switch and where incumbents are weak.',
    methodName: 'Parallel Quant + Qual agents with grounded citations',
    methodBlurb:
      'Run macro size, account demographics, and budget benchmarks from open/geo sources; run analyst predictions, Porter, and competitive/JTBD from Tier 1–2 + sentiment-quarantined reviews.',
    example:
      'Quant returns regional account counts from Census/MCA; Qual returns Porter scores and G2 pain clusters tagged sentiment-only.',
    pitfalls: [
      'Using G2 star ratings as TAM inputs.',
      'Inventing URLs or paywalled dollar figures.',
    ],
    successMetric: 'Locked Stage_2_Secondary_Intelligence_Dossier with deterministic confidence.',
    visual: {
      type: 'none',
      ariaLabel: 'Dual track research flowchart',
      caption: 'Quant track ‖ Qual track → dossier + confidence bars.',
    },
  },
  sufficiency: {
    title: 'Data Sufficiency Gate',
    whyItMatters:
      'When public data is thin, guessing destroys credibility. Close headcount and baseline-spend gaps with free/low-cost founder tasks — not Phase 4 interviews.',
    methodName: 'Deterministic confidence + sizing fallback instruments',
    methodBlurb:
      'If confidence < 70% on sizing-critical variables, complete auto-generated account-count and status-quo spend worksheets. Mom Test / WTP stay in Validation.',
    example:
      'Missing India SMB headcount → LinkedIn boolean + MCA tally sheet; founder enters verified account count.',
    pitfalls: [
      'Running Van Westendorp or concept tests here (those belong in Phase 4).',
      'Buying Sales Navigator / Wynter as the default path.',
    ],
    successMetric: 'Locked Stage_3_Primary_Validation_Log with confidence ≥ 70%.',
    visual: {
      type: 'none',
      ariaLabel: 'Confidence gate checklist',
      caption: 'Confidence bars vs 70% threshold → Manual Action Cards.',
    },
  },
  sizing: {
    title: 'Constrained TAM / SAM / SOM',
    whyItMatters:
      'Credible sizing triangulates Bottom-Up, Top-Down, and Value-Theory, reconciles divergence, and constrains SOM by runway and CAC — then hands Pricing/GTM guardrails to Validation.',
    methodName: 'Triangulation + divergence gate + MVP decision matrix',
    methodBlurb:
      'Compute Conservative/Base/Optimistic scenarios. If Top-Down and Bottom-Up diverge > 3×, lock Bottom-Up as the stage-gate metric. Emit typed Phase 3 master + Phase 4 handoff.',
    example:
      'Bottom-Up SAM $28M, Top-Down $120M (4×) → divergence root cause logged; Go for bootstrapped track on Bottom-Up.',
    pitfalls: [
      'Using “1% of TAM” as SOM without capacity constraints.',
      'Treating Markdown memo as the source of truth instead of typed JSON.',
    ],
    successMetric: 'Locked Phase_3_Market_Sizing_Artifact → Validation unlock.',
    visual: {
      type: 'none',
      ariaLabel: 'TAM SAM SOM triangulation chart',
      caption: 'Scenario bars + Porter radar + decision matrix.',
    },
  },
};

export const marketResearchCopy = {
  saveDraftLabel: 'Save draft',
  continueLabel: 'Continue',
  lockScopeLabel: 'Lock research scope',
  proceedToSecondary: 'Continue to Secondary Research',
  proceedToSufficiency: 'Continue to Sufficiency Gate',
  proceedToSizing: 'Continue to Sizing Report',
  proceedToValidation: 'Proceed to Validation →',
  secondaryPlaceholder:
    'Secondary research agent run lands next. Lock Research Scope to unlock this section’s build.',
  sufficiencyPlaceholder:
    'Sufficiency gate and manual sizing fallbacks land after Secondary Research.',
  sizingPlaceholder: 'TAM/SAM/SOM engine and decision report land after Sufficiency Gate.',
  scopeConfirmHelp:
    'Review inherited constraints. You may switch the primary hypothesis or lightly edit ACV / geo notes before locking.',
  primaryHypothesisLabel: 'Primary hypothesis to size',
  siblingHypothesesLabel: 'Sibling hypotheses (optional later runs)',
  queuedQueriesLabel: 'Queued research queries',
  geoPackLabel: 'Geo source pack',
  lockPhase3Label: 'Lock Phase 3 & unlock Validation',
  secondaryHelp:
    'Run dual-track secondary research from the locked scope. Confidence is scored deterministically — never by the model.',
  secondaryEmptyState:
    'No dossier yet. Start secondary research to populate macro size, demographics, Porter, and confidence bars.',
  runSecondaryLabel: 'Run secondary research',
  rerunSecondaryLabel: 'Re-run research',
  lockDossierLabel: 'Lock secondary dossier',
  trajectoryAria: 'Market size trajectory from baseline year to forecast year',
  trajectoryCaption: 'Baseline → forecast from open/geo sources (stub or live extract).',
  confidenceAria: 'Sizing-critical variable confidence bars with 70 percent threshold',
  confidenceCaption: 'Threshold 70%. Below-threshold variables feed the Sufficiency Gate.',
  porterAria: 'Porter five forces radar scores from one to five',
  porterCaption: 'Qualitative force scores (1–5) with evidence in the dossier extract.',
  sufficiencyHelp:
    'Close sizing-critical gaps with free/low-cost founder lookups. Mom Test, WTP, and concept tests stay in Validation.',
  sufficiencyAutoPassChip: 'Auto-pass ≥ 70%',
  sufficiencyTasksChip: 'Fallback tasks required',
  sufficiencyAutoPassBody:
    'All sizing-critical variables cleared the 70% deterministic confidence threshold. Acknowledge and lock to unlock sizing.',
  sufficiencyTasksIntro:
    'Complete the Manual Founder Action Cards below. Copy instruments, enter verified totals, then save and lock when confidence ≥ 70%.',
  sufficiencyConfidenceCaption: 'Merged secondary + founder-verified confidence (threshold 70%).',
  copyInstrumentLabel: 'Copy instrument',
  lockSufficiencyLabel: 'Lock sufficiency gate',
  sizingHelp:
    'Triangulate Bottom-Up, Top-Down, and Value-Theory. Divergence > 3× locks the stage gate to Bottom-Up. Typed JSON is the source of truth.',
  sizingEmptyState:
    'Compute TAM / SAM / SOM from the locked scope, dossier, and sufficiency fills.',
  computeSizingLabel: 'Compute sizing report',
  recomputeSizingLabel: 'Recompute',
  tamSamSomAria: 'TAM SAM SOM conservative base optimistic bar chart',
  tamSamSomCaption: 'Display table uses the stage-gate primary method (Bottom-Up when divergence fires).',
  divergenceAria: 'Top-Down versus Bottom-Up TAM divergence comparison',
  attachmentUploadLabel: 'Attach CSV / screenshot',
  attachmentUploadHint: 'CSV tally, pricing screenshot, or worksheet export (max 10MB).',
  attachmentUploadedPrefix: 'Attached',
  assumptionSlidersTitle: 'Assumption sliders (CAC-safe bands)',
  assumptionSlidersHelp:
    'Move only within server-derived bands. Recompute to refresh TAM/SAM/SOM.',
  recomputeWithSlidersLabel: 'Apply sliders & recompute',
} as const;
