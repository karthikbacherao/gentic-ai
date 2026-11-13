import type {
  IcpCandidate,
  IcpHypothesis,
} from '@/lib/problem-validation/artifacts/icp-schema';
import type { ValidationIngestContext } from '@/lib/problem-validation/ingest/phase1-2-3-ingest';

/**
 * Stub ICP persona generator — domain-agnostic templates seeded from Phase 2/3 hints.
 */
export function generateStubIcpCandidates(ctx: ValidationIngestContext): IcpCandidate[] {
  const domain = ctx.industryLabel || ctx.targetIcpHint || 'target buyer';
  const pain = ctx.quantifiedPainHint || ctx.jtbdPainThemes[0] || 'manual workaround cost/time';
  const statusQuo = ctx.statusQuoHint || 'spreadsheets / status-quo tools';
  const hypothesisBase = ctx.primaryHypothesisTitle || 'the core problem hypothesis';

  const templates: IcpCandidate[] = [
    {
      segmentId: 'ICP-01',
      segmentName: `Primary operators — ${domain}`,
      strictDefinition: `Operators in ${domain} who personally own the workflow around ${pain} and already pay time or cash to patch it.`,
      lookingFor: `A faster, audit-ready way to clear ${pain} without adding headcount.`,
      triggerProblem: `Recurring operational trigger: ${pain}`,
      solutionHook: `Replace ${statusQuo} with a structured workflow that captures the same proof in minutes.`,
      firmographicFilters: `Matches Phase 2 ICP hint: ${ctx.targetIcpHint || 'primary beachhead'}; mid-market operators with budget authority.`,
      buyingCenterMapping: 'Economic buyer / budget owner in the buying center (payer) + day-to-day operator (champion).',
      observablePriorBehavior: `Actively maintaining ${statusQuo}; hiring or outsourcing around the pain.`,
      sourceRefs: ['phase2.primary_hypothesis', 'phase3.handoff'],
    },
    {
      segmentId: 'ICP-02',
      segmentName: `Finance / Ops controllers — ${domain}`,
      strictDefinition: `Controllers or ops leads in ${domain} accountable for leakage, audits, or reconciliation who already run heavy spreadsheet models.`,
      lookingFor: 'Period-close confidence and fewer surprise variances without hiring more analysts.',
      triggerProblem: 'Period-end audit, reconciliation, or budget variance pressure.',
      solutionHook: 'Automated evidence trail that replaces fragile spreadsheet reconciliation.',
      firmographicFilters: 'Controllers / ops leads; teams with recurring close / audit cycles.',
      buyingCenterMapping: 'CFO / Controller as payer; senior analyst as influencer.',
      observablePriorBehavior: 'Heavy spreadsheet models; forum posts or tickets about reconciliation pain.',
      sourceRefs: ['phase3.jtbd_themes'],
    },
    {
      segmentId: 'ICP-03',
      segmentName: `Deal / growth analysts — ${domain}`,
      strictDefinition: `Analysts under hard deadlines on diligence or launch who already burn nights or external spend when windows compress.`,
      lookingFor: 'Compressed diligence or launch windows without quality loss.',
      triggerProblem: 'Compressed diligence or launch windows.',
      solutionHook: `Structured intake that preserves narrative quality under time pressure related to ${hypothesisBase}.`,
      firmographicFilters: 'Analysts / associates on deal or launch teams with IC or go-live deadlines.',
      buyingCenterMapping: 'Managing director / head of growth as payer; analyst as champion.',
      observablePriorBehavior: 'Rush external spend; late nights before IC / launch reviews.',
      sourceRefs: ['phase2.hypotheses'],
    },
    {
      segmentId: 'ICP-04',
      segmentName: `Field / sales delivery leads — ${domain}`,
      strictDefinition: `Team leads assembling customer-facing packages from raw inputs who already outsource junior or freelance assembly.`,
      lookingFor: 'Faster assembly of decks / plans without dropping quality.',
      triggerProblem: 'Manual assembly of decks / plans from unstructured sources.',
      solutionHook: 'Reusable assembly workflow that cuts junior rework.',
      firmographicFilters: 'Team leads assembling customer-facing packages from raw inputs.',
      buyingCenterMapping: 'Team principal / managing broker equivalent as payer.',
      observablePriorBehavior: 'Outsourcing junior or freelance assembly work.',
      sourceRefs: ['phase3.gtm'],
    },
    {
      segmentId: 'ICP-05',
      segmentName: `Outsourced service operators — ${domain}`,
      strictDefinition: `Boutique BPO / agency ops directors selling manual capacity who hire surge QA when volume spikes.`,
      lookingFor: 'Margin protection when volume spikes without permanent headcount.',
      triggerProblem: 'Margin compression when volume spikes.',
      solutionHook: 'Augment service capacity with structured automation that preserves billable quality.',
      firmographicFilters: 'Boutique BPO / agency ops directors selling manual service capacity.',
      buyingCenterMapping: 'Agency founder / COO as payer.',
      observablePriorBehavior: 'Hiring surge for QA / junior capacity; advertising services.',
      sourceRefs: ['phase3.handoff'],
    },
    {
      segmentId: 'ICP-06',
      segmentName: `Long-tail / low-complexity reserve — ${domain}`,
      strictDefinition: `Smaller operators with simpler workflows, low WTP, and mild inconvenience rather than budget urgency.`,
      lookingFor: 'Cheap convenience improvements with minimal process change.',
      triggerProblem: 'Mild inconvenience without budget urgency.',
      solutionHook: 'Lightweight template improvements (usually reserve / kill candidate).',
      firmographicFilters: 'Smaller operators with simpler workflows and lower WTP.',
      buyingCenterMapping: 'Owner-operator as sole payer.',
      observablePriorBehavior: 'Uses standardized templates; low switching motivation.',
      sourceRefs: ['reserve'],
    },
  ];

  return templates;
}

/**
 * Generate ICP hypotheses for selected Top-5 segment IDs.
 */
export function generateStubIcpHypotheses(
  candidates: IcpCandidate[],
  selectedSegmentIds: string[],
  ctx?: Pick<ValidationIngestContext, 'primaryHypothesisTitle' | 'quantifiedPainHint'>,
): Record<string, IcpHypothesis> {
  const byId = Object.fromEntries(candidates.map((c) => [c.segmentId, c]));
  const pain = ctx?.quantifiedPainHint || 'status-quo rework cost';
  const titleHint = ctx?.primaryHypothesisTitle || 'core problem';
  const out: Record<string, IcpHypothesis> = {};

  for (const segmentId of selectedSegmentIds.slice(0, 5)) {
    const persona = byId[segmentId];
    if (!persona) continue;
    out[segmentId] = {
      segmentId,
      hypothesisTitle: `${persona.segmentName}: buyers will confirm acute past-behavior pain around ${titleHint}`,
      personaBackground: `${persona.strictDefinition} Buying center: ${persona.buyingCenterMapping}. Filters: ${persona.firmographicFilters}`,
      problemMeasurableEffect: `If true, startups targeting this ICP should see measurable willingness to switch when ${persona.triggerProblem} hits — tracked via hard $/hrs and artifact share rate.`,
      coreAssumption: `This ICP already spends meaningful time or money on ${persona.observablePriorBehavior} because of ${persona.triggerProblem}.`,
      h1: `≥60% of quality-gated interviews in ${persona.segmentName} confirm a verifiable past action + quantified cost/time related to ${pain}.`,
      h0: `Interviewed buyers in ${persona.segmentName} do not show consistent past-behavior pain or quantified loss — ICP is weak or false.`,
      methodologyParameters: `Mom Test interviews only (past behavior). Target quota allocated on Validation Board. Out-of-network preferred. Evidence: notes/transcript required; extract → confirm; checklist gate.`,
      additionalFatalRisks: `Wrong buyer in buying center; solution pitching contaminates evidence; warm-network bias; ${persona.solutionHook} assumed before problem is proven.`,
    };
  }

  return out;
}

export function defaultQuotasForTop5(interviewFloor: number): number[] {
  const total = Math.max(interviewFloor, 5);
  const base = [1, 1, 1, 1, 1];
  const baseSum = base.reduce((a, b) => a + b, 0);
  if (total === baseSum) return base;
  const scaled = base.map((n) => Math.max(1, Math.round((n * total) / baseSum)));
  const drift = total - scaled.reduce((a, b) => a + b, 0);
  scaled[0] += drift;
  return scaled;
}
