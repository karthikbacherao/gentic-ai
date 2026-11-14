/**
 * Founder-facing questionnaire copy for Phase 5 pathways and Lean Canvas blocks.
 * Answers map into typed artifact fields; labels avoid accelerator jargon.
 */

import type { CanvasBlockKey } from '@/lib/hypothesis/artifacts/lean-canvas-schema';
import type {
  BusinessPathwayId,
  HypothesisPathwayId,
} from '@/lib/hypothesis/artifacts/pathways';

export type QuestionnaireField = {
  id: string;
  label: string;
  helper?: string;
  multiline?: boolean;
  minRows?: number;
  /** Optional numeric input */
  inputType?: 'text' | 'number';
};

export const formulationPathwayQuestions: Record<
  Exclude<HypothesisPathwayId, 'A4_sequoia_future_back'>,
  { title: string; intro: string; fields: QuestionnaireField[] }
> = {
  A1_strategyzer_xyz: {
    title: 'Your testable hypothesis (plain English)',
    intro:
      'Answer as if briefing a co-founder. We’ll turn this into an XYZ prediction and landing-page variants for Phase 6.',
    fields: [
      {
        id: 'targetIcp',
        label: 'Who is hurting most right now?',
        helper: 'Role + company type (e.g. VP Asset Management at mid-market CRE firms).',
        multiline: true,
        minRows: 3,
      },
      {
        id: 'triggerEvent',
        label: 'What moment forces them to act this quarter?',
        helper: 'Deal close, audit, month-end, refinancing, annual reconciliation…',
        multiline: true,
        minRows: 2,
      },
      {
        id: 'statusQuoProblem',
        label: 'What do they do today — and what does that cost in time or money?',
        helper: 'Use numbers from your discovery interviews when you can.',
        multiline: true,
        minRows: 4,
      },
      {
        id: 'solutionMechanism',
        label: 'In one clear sentence, what would “done” look like for them?',
        helper: 'Outcome + how (without listing every feature).',
        multiline: true,
        minRows: 3,
      },
      {
        id: 'pricingAnchor',
        label: 'What would you charge, and why is that cheaper than today’s pain?',
        multiline: true,
        minRows: 2,
      },
      {
        id: 'visitorConversionPercent',
        label: 'Of 100 right people who see a simple landing page, how many leave their work email?',
        helper: 'Default suggestion from similar B2B pretotypes: ~12. Edit if you have a reason.',
        inputType: 'number',
      },
      {
        id: 'minPaidDepositsOrLois',
        label: 'Before you build the full product, how many people must put down a small pilot deposit / paid LOI?',
        helper: 'Default suggestion: 5.',
        inputType: 'number',
      },
      {
        id: 'depositAmountUsd',
        label: 'How large should that refundable pilot deposit be (USD)?',
        helper: 'Default suggestion: 1000.',
        inputType: 'number',
      },
      {
        id: 'primaryHeroHook',
        label: 'Landing page headline — in their words, not yours',
        helper: 'Steal language from interviews. This becomes your primary A/B variant.',
        multiline: true,
        minRows: 3,
      },
      {
        id: 'primaryCta',
        label: 'Primary call-to-action button text',
        helper: 'e.g. Start 10-lease pilot ($1,000 deposit)',
        multiline: true,
        minRows: 2,
      },
    ],
  },
  A2_yc_hair_on_fire: {
    title: 'Hair-on-fire wedge (10×)',
    intro: 'Strip to one acute bottleneck. Prove a ≥10× win on that step before anything else.',
    fields: [
      {
        id: 'bottleneck',
        label: 'What’s the single step that makes people swear out loud?',
        multiline: true,
        minRows: 3,
      },
      {
        id: 'statusQuoBaseline',
        label: 'How long or expensive is that step today?',
        multiline: true,
        minRows: 3,
      },
      {
        id: 'tenXTarget',
        label: 'What would “10× better” look like in concrete terms?',
        multiline: true,
        minRows: 3,
      },
      {
        id: 'ahaMoment',
        label: 'What’s the “aha” moment that proves the wedge worked?',
        multiline: true,
        minRows: 3,
      },
      {
        id: 'speedOrCostMultiple',
        label: 'Target multiple (must be ≥10)',
        inputType: 'number',
      },
      {
        id: 'wedgeFeatureId',
        label: 'Which capability in your pain→feature table proves this? (Feature ID)',
        helper: 'Use FEAT-01 style id from the matrix above.',
      },
    ],
  },
  A3_hbs_switching: {
    title: 'Why would they switch this quarter?',
    intro: 'Map push, pull, anxiety, and habit — then write the switching story.',
    fields: [
      {
        id: 'push',
        label: 'What pushes them away from the status quo?',
        multiline: true,
        minRows: 3,
      },
      {
        id: 'pull',
        label: 'What would pull them toward your solution?',
        multiline: true,
        minRows: 3,
      },
      {
        id: 'anxiety',
        label: 'What are they scared of if they switch?',
        helper: 'Trust, AI mistakes, IT/procurement, looking foolish…',
        multiline: true,
        minRows: 3,
      },
      {
        id: 'habit',
        label: 'What habit keeps them stuck even when it hurts?',
        multiline: true,
        minRows: 3,
      },
      {
        id: 'switchingNarrative',
        label: 'In one paragraph: why would a champion switch this quarter?',
        multiline: true,
        minRows: 5,
      },
      {
        id: 'primaryRelieverFeatureId',
        label: 'Which capability most reduces anxiety or habit friction? (Feature ID)',
      },
    ],
  },
};

export const businessPathwayQuestions: Record<
  BusinessPathwayId,
  { title: string; intro: string; fields: QuestionnaireField[] }
> = {
  B1_lean_canvas_nfx: {
    title: 'Lean Canvas overview',
    intro:
      'Click a card on the canvas below to answer a short questionnaire for that block. Prefill from prior phases anytime.',
    fields: [
      {
        id: 'moatsImmediate',
        label: 'Why can’t a generic AI chat + spreadsheet replace you in the next 6 months?',
        helper: 'Immediate moats — domain, trust UX, workflow lock-in…',
        multiline: true,
        minRows: 4,
      },
      {
        id: 'moatsLongRun',
        label: 'What gets stronger the more customers you win over the next 1–3 years?',
        helper: 'Long-run moats — data flywheel, switching costs, network effects…',
        multiline: true,
        minRows: 4,
      },
    ],
  },
  B2_osterwalder_bmc: {
    title: 'How the business runs (BMC)',
    intro: 'Describe partners, activities, and money flow in plain language.',
    fields: [
      { id: 'keyPartners', label: 'Who do you need alongside you to deliver this?', multiline: true, minRows: 3 },
      { id: 'keyActivities', label: 'What must you do every week to keep customers happy?', multiline: true, minRows: 3 },
      { id: 'keyResources', label: 'What assets or skills make this possible?', multiline: true, minRows: 3 },
      { id: 'valuePropositions', label: 'What value do customers hire you for?', multiline: true, minRows: 3 },
      { id: 'customerRelationships', label: 'How do you win and keep the relationship (pilot → self-serve)?', multiline: true, minRows: 3 },
      { id: 'channels', label: 'How do you reach them without burning cash?', multiline: true, minRows: 3 },
      { id: 'customerSegments', label: 'Who pays first?', multiline: true, minRows: 3 },
      { id: 'costStructure', label: 'Where does the money go each month?', multiline: true, minRows: 3 },
      { id: 'revenueStreams', label: 'How do you get paid (subscription, usage, both)?', multiline: true, minRows: 3 },
    ],
  },
  B3_sequoia_unit_econ: {
    title: 'Unit economics story',
    intro: 'Sketch the path to durable growth — not a perfect spreadsheet.',
    fields: [
      { id: 'tamNarrative', label: 'How big is the beachhead, and what’s next after you win it?', multiline: true, minRows: 4 },
      { id: 'ndrTargetPercent', label: 'Target net dollar retention % (e.g. 110)', inputType: 'number' },
      { id: 'cacPaybackMonths', label: 'Months to pay back customer acquisition cost', inputType: 'number' },
      { id: 'grossMarginTargetPercent', label: 'Target gross margin %', inputType: 'number' },
      { id: 'pathTo100mArr', label: 'In a few sentences, how could this become a very large business?', multiline: true, minRows: 4 },
      { id: 'year1SomArrUsd', label: 'Year-1 ARR you believe is realistic (USD)', inputType: 'number' },
    ],
  },
  B4_yc_default_alive: {
    title: 'Default alive / ramen math',
    intro: 'Survive first. Growth second.',
    fields: [
      { id: 'monthlyBurnUsd', label: 'True monthly cash burn (USD)', inputType: 'number' },
      { id: 'wowGrowthPercent', label: 'Weekly growth % you need while alive', inputType: 'number' },
      { id: 'monthsToRamen', label: 'Months until ramen profitability', inputType: 'number' },
      { id: 'personalRunwayMonths', label: 'Personal runway (months)', inputType: 'number' },
      { id: 'ramenRevenueTargetUsd', label: 'Monthly revenue that covers ramen (USD)', inputType: 'number' },
      { id: 'notes', label: 'Anything else about survival constraints?', multiline: true, minRows: 3 },
    ],
  },
};

export const leanCanvasBlockQuestions: Record<
  CanvasBlockKey,
  { title: string; intro: string; fields: QuestionnaireField[] }
> = {
  problem: {
    title: 'Problem',
    intro: 'Top pains your beachhead already confirmed — plus what they use today.',
    fields: [
      { id: 'topPains', label: 'What are the top 1–3 pains (with numbers if you have them)?', multiline: true, minRows: 4 },
      { id: 'alternatives', label: 'What do they use instead today, and how does that fail?', multiline: true, minRows: 3 },
    ],
  },
  customerSegments: {
    title: 'Customer segments',
    intro: 'Who buys first — and who champions the tool day to day?',
    fields: [
      { id: 'beachhead', label: 'Describe your beachhead customer in one short paragraph.', multiline: true, minRows: 3 },
      { id: 'buyingCenter', label: 'Who is the economic buyer vs daily champion?', multiline: true, minRows: 3 },
      { id: 'earlyTrigger', label: 'What trigger makes an early adopter raise their hand?', multiline: true, minRows: 2 },
    ],
  },
  uniqueValueProposition: {
    title: 'Unique value proposition',
    intro: 'One sentence they would repeat to a colleague.',
    fields: [
      { id: 'uvp', label: 'Write the single-sentence promise.', multiline: true, minRows: 3 },
      { id: 'concept', label: 'High-level concept (optional analogy).', multiline: true, minRows: 2 },
    ],
  },
  solution: {
    title: 'Solution',
    intro: 'Only the capabilities that map 1:1 to validated pains.',
    fields: [
      { id: 'mvpFeatures', label: 'List the MVP capabilities (one per line) tied to discovery pains.', multiline: true, minRows: 4 },
      { id: 'outOfScope', label: 'What are you explicitly not building in v1?', multiline: true, minRows: 3 },
    ],
  },
  channels: {
    title: 'Channels',
    intro: 'How you reach them without lighting money on fire.',
    fields: [
      { id: 'warm', label: 'Warm paths you already have (design partners, intros).', multiline: true, minRows: 3 },
      { id: 'outbound', label: 'Cold / outbound approach (if any).', multiline: true, minRows: 2 },
      { id: 'guardrail', label: 'Paid ads rule of thumb until CAC payback is proven?', multiline: true, minRows: 2 },
    ],
  },
  revenueStreams: {
    title: 'Revenue streams',
    intro: 'How cash comes in — recurring, usage, or both.',
    fields: [
      { id: 'pricing', label: 'Describe pricing in plain English (base + overage if any).', multiline: true, minRows: 3 },
      { id: 'year1', label: 'Rough Year-1 customer / ARR target (optional).', multiline: true, minRows: 2 },
    ],
  },
  costStructure: {
    title: 'Cost structure',
    intro: 'Keep it lean — what you actually spend.',
    fields: [
      { id: 'fixed', label: 'Fixed monthly costs (tools, infra).', multiline: true, minRows: 2 },
      { id: 'variable', label: 'Variable costs per customer or job (e.g. AI/OCR).', multiline: true, minRows: 2 },
      { id: 'gtm', label: 'GTM / outbound stack cost.', multiline: true, minRows: 2 },
    ],
  },
  keyMetrics: {
    title: 'Key metrics',
    intro: 'What you’ll watch from landing page → paid pilot → retention.',
    fields: [
      { id: 'acquisition', label: 'Acquisition / landing conversion targets.', multiline: true, minRows: 2 },
      { id: 'activation', label: 'Activation “aha” metric.', multiline: true, minRows: 2 },
      { id: 'revenueRetention', label: 'Revenue and retention targets.', multiline: true, minRows: 2 },
    ],
  },
  unfairAdvantage: {
    title: 'Unfair advantage',
    intro: 'What is hard to copy in the next 6–36 months?',
    fields: [
      { id: 'immediate', label: 'Advantages you have on day one.', multiline: true, minRows: 3 },
      { id: 'compounding', label: 'Advantages that compound with usage / customers.', multiline: true, minRows: 3 },
    ],
  },
};

export function answersToBodyMarkdown(
  fields: QuestionnaireField[],
  answers: Record<string, string>,
): string {
  return fields
    .map((f) => {
      const a = (answers[f.id] || '').trim();
      if (!a) return '';
      return `**${f.label}**\n${a}`;
    })
    .filter(Boolean)
    .join('\n\n');
}

export function blockIsComplete(
  fields: QuestionnaireField[],
  answers: Record<string, string> | undefined,
): boolean {
  if (!answers) return false;
  return fields.every((f) => (answers[f.id] || '').trim().length > 0);
}
