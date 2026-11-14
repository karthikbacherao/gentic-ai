/**
 * Problem/Solution Hypothesis (Phase 5) CMS: section copy, pathways, explainers, ids.
 */

export const hypothesisSectionIds = ['formulation', 'canvas', 'rat'] as const;
export type HypothesisCmsSectionId = (typeof hypothesisSectionIds)[number];

export const hypothesisIds = {
  page: 'launchos-hyp-page',
  section: (id: string) => ({
    root: `launchos-hyp-${id}`,
    explainer: `launchos-hyp-${id}-explainer`,
    form: `launchos-hyp-${id}-form`,
    report: `launchos-hyp-${id}-report`,
    error: `launchos-hyp-${id}-error`,
    back: `launchos-hyp-${id}-back`,
    continue: `launchos-hyp-${id}-continue`,
    visual: `launchos-hyp-${id}-visual`,
    field: (fieldId: string) => `launchos-hyp-${id}-${fieldId}`,
    fieldLabel: (fieldId: string) => `launchos-hyp-${id}-${fieldId}-label`,
  }),
  stepper: {
    root: 'launchos-hyp-stepper',
    step: (id: string) => `launchos-hyp-step-${id}`,
  },
  canvasBlock: (key: string) => `launchos-hyp-canvas-block-${key}`,
} as const;

export const hypothesisStepper = {
  title: 'Problem/Solution Hypothesis',
  description:
    'Phase 5: lock a falsifiable solution hypothesis, business model (Lean Canvas or alternate pathway), and Top 3 RATs before pretotyping.',
  sections: [
    { id: 'formulation', label: 'Hypothesis Formulation' },
    { id: 'canvas', label: 'Lean Canvas + Moats' },
    { id: 'rat', label: 'RAT + Exit Gate' },
  ],
} as const;

export const hypothesisPathwayCms = {
  A1_strategyzer_xyz: {
    label: 'A1 · Strategyzer VPC + Savoia XYZ',
    blurb: '1:1 pain→reliever mapping with a numerical “At least X% of Y will do Z” prediction for Phase 6 gates.',
    bestFit: 'B2B workflow SaaS → fake-door conversion metrics',
  },
  A2_yc_hair_on_fire: {
    label: 'A2 · YC Hair-on-Fire / 10× wedge',
    blurb: 'Single acute bottleneck; prove ≥10× speed or cost improvement on one wedge step.',
    bestFit: 'Technical builders shipping a single-loop tool',
  },
  A3_hbs_switching: {
    label: 'A3 · HBS JTBD Switching Forces',
    blurb: 'Model push + pull against habit inertia and adoption anxiety before specifying features.',
    bestFit: 'Complex enterprise / legacy ERP replacement',
  },
  A4_sequoia_future_back: {
    label: 'A4 · Sequoia Future-Back (disqualified)',
    blurb: '3–5 year inflection narrative for venture-scale fundraising — conflicts with bootstrapped track.',
    bestFit: 'Seed / Series A tracks only',
  },
} as const;

export const businessPathwayCms = {
  B1_lean_canvas_nfx: {
    label: 'B1 · Lean Canvas + NFX moats',
    blurb: 'Problem / Solution / UVP / Unfair Advantage with immediate vs long-run defensibility.',
    bestFit: 'Bootstrapped & pre-PMF software',
  },
  B2_osterwalder_bmc: {
    label: 'B2 · Osterwalder Business Model Canvas',
    blurb: 'Key Partners, Activities, Resources, and Relationships alongside value and revenue.',
    bestFit: 'Ops-heavy or partnership-driven models',
  },
  B3_sequoia_unit_econ: {
    label: 'B3 · Sequoia unit economics',
    blurb: 'TAM path, NDR, CAC payback, and gross margin toward venture-scale ARR.',
    bestFit: 'Institutional fundraising trajectory',
  },
  B4_yc_default_alive: {
    label: 'B4 · YC Default Alive / ramen',
    blurb: 'Burn, WoW growth, and months to ramen profitability for short-runway founders.',
    bestFit: 'Solo technical founders with tight runway',
  },
} as const;

export const hypothesisExplainers: Record<
  HypothesisCmsSectionId,
  {
    title: string;
    whyItMatters: string;
    methodName: string;
    methodBlurb: string;
    example: string;
    pitfalls: string[];
    successMetric?: string;
    visual: {
      type: 'matrix_2x2' | 'radar_5' | 'ikigai' | 'flow_horizontal' | 'process_steps' | 'none';
      ariaLabel: string;
      caption: string;
      steps?: Array<{ id: string; title: string; blurb?: string }>;
    };
  }
> = {
  formulation: {
    title: 'Hypothesis Formulation',
    whyItMatters:
      'Without a falsifiable XYZ (or pathway-equivalent) and 1:1 pain→feature traceability, Phase 6 landing tests measure noise—not demand for a specific solution.',
    methodName: 'Pathway A* (default A1: Strategyzer VPC + Savoia XYZ)',
    methodBlurb:
      'Explainer → pick a pathway → answer a plain-English questionnaire (optional prefill from Phase 4) → lock a report that calls out the master hypothesis.',
    example:
      'Choose A1, prefill from Phase 4, refine the XYZ questions, lock — report shows hypothesis + pain→feature + landing variants.',
    pitfalls: [
      'Skipping pathway choice and answering the wrong questionnaire.',
      'Leaving blank pain→feature rows after prefill.',
      'Vague answers without numbers from discovery.',
    ],
    successMetric: 'Locked Stage_5_1 + readable hypothesis report.',
    visual: {
      type: 'process_steps',
      ariaLabel: 'Hypothesis formulation flow from evidence to locked XYZ',
      caption: 'Evidence in → pathway → questionnaire → falsifiable hypothesis out.',
      steps: [
        { id: 'evidence', title: 'Phase 4 evidence', blurb: 'ICPs, frictions, anxieties' },
        { id: 'pathway', title: 'Pick pathway', blurb: 'A1 XYZ · A2 10× · A3 switch' },
        { id: 'questions', title: 'Questionnaire', blurb: 'Plain-English answers' },
        { id: 'lock', title: 'Lock & report', blurb: 'XYZ + experiment tables' },
      ],
    },
  },
  canvas: {
    title: 'Business Model + Moats',
    whyItMatters:
      'Vertical AI dies from unpaid features or commoditization. The canvas forces Unfair Advantage and unit-econ clarity before engineering.',
    methodName: 'Pathway B* (default B1: Ash Maurya Lean Canvas + NFX)',
    methodBlurb:
      'Explainer → pick a business pathway → prefill and complete questionnaires (B1 uses compact canvas cards) → lock a readable canvas report.',
    example:
      'Choose B1, prefill, click Problem → answer questions under the canvas → Done chips → lock moats.',
    pitfalls: [
      'Leaving canvas cards incomplete before lock.',
      'Skipping moats on B1.',
      'Ignoring Phase 4 ACV when pricing.',
    ],
    successMetric: 'Locked Stage_5_2 + canvas report layout.',
    visual: {
      type: 'process_steps',
      ariaLabel: 'Business model flow from pathway to locked canvas',
      caption: 'Pathway → compact Lean Canvas / form → moats → locked report.',
      steps: [
        { id: 'pathway', title: 'Pick pathway', blurb: 'B1 Lean · B2–B4 alts' },
        { id: 'canvas', title: 'Fill blocks', blurb: 'Cards + questions below' },
        { id: 'moats', title: 'Moats', blurb: 'Near-term vs compounding' },
        { id: 'lock', title: 'Lock & report', blurb: 'Readable model summary' },
      ],
    },
  },
  rat: {
    title: 'Riskiest Assumption Test + Exit Gate',
    whyItMatters:
      'Most canvases hide fatal unknowns. RAT turns them into Phase 6 instruments with pass/fail criteria before you burn the 45-day build.',
    methodName: 'RAT ledger (Solution + Pricing) → Top 3 → Phase 5 lock',
    methodBlurb:
      'Prefill assumptions from your locked hypothesis + canvas. Pick Top 3. Report shows experiment tables and exit-gate outcomes.',
    example:
      'Top 3 table: cash deposit conversion, citation trust UX, recurring vs transactional pricing.',
    pitfalls: [
      'Testing vanity assumptions instead of business killers.',
      'Vague “customers will love it” without a pass metric.',
    ],
    successMetric: 'Locked Phase_5 master → Pretotyping unlock + report.',
    visual: {
      type: 'process_steps',
      ariaLabel: 'RAT flow from assumptions to Phase 6 unlock',
      caption: 'Extract → rank → Top 3 experiments → Phase 6 gateway.',
      steps: [
        { id: 'extract', title: 'Extract RATs', blurb: 'Solution + pricing risks' },
        { id: 'rank', title: 'Rank Top 3', blurb: 'Lethality × weak evidence' },
        { id: 'criteria', title: 'Pass criteria', blurb: 'Falsifiable Phase 6 tests' },
        { id: 'unlock', title: 'Unlock', blurb: 'Pretotyping · IDE stays locked' },
      ],
    },
  },
};

export const hypothesisCopy = {
  saveDraftLabel: 'Save draft',
  continueLabel: 'Continue',
  continueToPathwayLabel: 'Continue to pathway selection',
  continueToQuestionnaireLabel: 'Continue to questionnaire',
  generateLabel: 'Prefill from previous phases',
  lockFormulationLabel: 'Lock Hypothesis Formulation',
  proceedToCanvas: 'Continue to Business Model',
  lockCanvasLabel: 'Lock Business Model',
  proceedToRat: 'Continue to RAT + Exit Gate',
  lockPhase5Label: 'Lock Phase 5 & unlock Pretotyping',
  proceedToPretotyping: 'Proceed to Pretotyping →',
  formulationHelp:
    'Answer the plain-English questionnaire for your selected pathway. Prefill from Phase 4 anytime — it uses the pathway you already chose.',
  canvasHelp:
    'Prefill from prior phases, then complete the questionnaire for your selected business pathway. On Lean Canvas, click a small card — its questions appear below.',
  ratHelp:
    'Prefill RATs, edit pass criteria, and select exactly three experiments for Phase 6. After you save, the ledger shows as a readable table — use Edit RATs to change it.',
  guardrailsTitle: 'Phase 4 solution guardrails',
  moatsImmediateTitle: 'Immediate moats (Day 1–Mo 6)',
  moatsLongRunTitle: 'Long-run moats (Mo 12–36+)',
} as const;
