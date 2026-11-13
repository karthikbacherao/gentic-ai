/**
 * Problem/Solution Hypothesis (Phase 5) CMS: section copy, explainers, ids.
 */

export const hypothesisSectionIds = ['canvas', 'rat', 'vpc'] as const;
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
} as const;

export const hypothesisStepper = {
  title: 'Problem/Solution Hypothesis',
  description:
    'Phase 5: lock a Lean Canvas from validated evidence, prioritize Riskiest Assumption Tests, and map a Value Proposition Canvas before pretotyping.',
  sections: [
    { id: 'canvas', label: 'Lean Canvas' },
    { id: 'rat', label: 'RAT Prioritization' },
    { id: 'vpc', label: 'Value Prop + Exit' },
  ],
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
      type: 'matrix_2x2' | 'radar_5' | 'ikigai' | 'flow_horizontal' | 'none';
      ariaLabel: string;
      caption: string;
    };
  }
> = {
  canvas: {
    title: 'Interactive Lean Canvas',
    whyItMatters:
      'A one-page Lean Canvas forces clarity on problem, segments, UVP, and solution — grounded in Phase 4 evidence, not wishful features.',
    methodName: 'Ash Maurya 9-block Lean Canvas',
    methodBlurb:
      'Prefill nine blocks from validated beachheads, JTBD frictions, and pricing/GTM hints. Edit, then lock before ranking assumptions.',
    example:
      'Problem block cites verified $18k–$45k/yr status-quo loss; Customer Segments list ICP-01/02/03 beachheads only.',
    pitfalls: [
      'Writing a solution before acknowledging Phase 4 guardrails.',
      'Inventing customer segments that failed discovery.',
    ],
    successMetric: 'Locked Stage_5_1 Lean Canvas artifact.',
    visual: {
      type: 'none',
      ariaLabel: 'Nine block lean canvas grid',
      caption: 'Phase 4 evidence → 9-block Lean Canvas → lock.',
    },
  },
  rat: {
    title: 'Riskiest Assumption Test',
    whyItMatters:
      'Most canvases hide fatal unknowns. RAT surfaces the riskiest assumptions and turns them into falsifiable Phase 6 tests.',
    methodName: 'Risk × evidence ranking',
    methodBlurb:
      'Extract assumptions from canvas blocks. Score impact if wrong and evidence strength. Lock Top 3 with pass/fail criteria and suggested pretotype instruments.',
    example:
      'Top RAT: “Buyers will pay ≥$14.5k ACV” → smoke landing with pricing CTA; pass if >10% qualified conversion.',
    pitfalls: [
      'Testing vanity assumptions instead of business-model killers.',
      'Vague “customers will love it” without a pass/fail metric.',
    ],
    successMetric: 'Locked Top 3 RATs with falsifiable criteria.',
    visual: {
      type: 'flow_horizontal',
      ariaLabel: 'Assumptions ranked into top three tests',
      caption: 'Canvas assumptions → rank → Top 3 falsifiable RATs.',
    },
  },
  vpc: {
    title: 'Value Proposition Canvas + Exit Gate',
    whyItMatters:
      'Features must be hired for validated jobs and pains. VPC enforces 1:1 traceability before any pretotype build.',
    methodName: 'Strategyzer VPC + hard stage gate',
    methodBlurb:
      'Confirm Jobs/Pains/Gains from Phase 4. Map ≤3 lightweight features as pain relievers. Lock Phase 5 only when coverage and RATs clear the gate.',
    example:
      'Three frictions → three features (PDF citation extract, Excel export, CAM clause pack) with 100% pain coverage.',
    pitfalls: [
      'Orphan features with no mapped pain.',
      'Unlocking pretotyping with an empty RAT backlog.',
    ],
    successMetric: 'Locked Phase_5 master → Pretotyping unlock.',
    visual: {
      type: 'matrix_2x2',
      ariaLabel: 'Value proposition pain to feature matrix',
      caption: 'Pains ↔ Features matrix → Phase 6 unlock.',
    },
  },
};

export const hypothesisCopy = {
  saveDraftLabel: 'Save draft',
  continueLabel: 'Continue',
  lockCanvasLabel: 'Lock Lean Canvas',
  proceedToRat: 'Continue to RAT Prioritization',
  proceedToVpc: 'Continue to Value Prop + Exit',
  proceedToPretotyping: 'Proceed to Pretotyping →',
  lockRatLabel: 'Lock Top 3 RATs',
  lockPhase5Label: 'Lock Phase 5 & unlock Pretotyping',
  canvasHelp:
    'Edit the nine Lean Canvas blocks. Solution must respect Phase 4 guardrails shown as chips.',
  canvasPlaceholder: 'Generate a draft Lean Canvas from your locked Phase 4 evidence.',
  ratHelp:
    'Rank assumptions by impact and evidence weakness. Lock exactly three falsifiable tests for Phase 6.',
  ratPlaceholder: 'Extract and rank assumptions after the Lean Canvas is locked.',
  vpcHelp:
    'Map top validated pains to at most three lightweight features. Clear the exit gate to unlock Pretotyping.',
  vpcPlaceholder: 'Build the Value Proposition Canvas after RATs are locked.',
  guardrailsTitle: 'Phase 4 solution guardrails',
} as const;
