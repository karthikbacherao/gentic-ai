import type { FormulationDraft } from '@/lib/hypothesis/artifacts/formulation-schema';
import type { LeanCanvasDraft } from '@/lib/hypothesis/artifacts/lean-canvas-schema';
import {
  emptyMauryaBlocks,
  teasersFromBody,
} from '@/lib/hypothesis/artifacts/lean-canvas-schema';
import {
  computeRiskScore,
  type RatAssumption,
} from '@/lib/hypothesis/artifacts/rat-schema';
import type { Phase4IngestPack } from '@/lib/hypothesis/ingest/phase4-ingest';
import type {
  CanvasGenerateInput,
  FormulationGenerateInput,
  HypothesisGenerationProvider,
  ProviderResult,
  RatExtractInput,
} from './types';

function monthlyFromAcv(acv?: number): string {
  if (!acv || acv <= 0) return '$1,200/mo base + usage overage';
  const mo = Math.round(acv / 12);
  return `$${mo.toLocaleString('en-US')}/mo (≈$${acv.toLocaleString('en-US')}/yr) base + usage overage`;
}

function buildMatrix(ingest: Phase4IngestPack): FormulationDraft['painFeatureMatrix'] {
  const rows: FormulationDraft['painFeatureMatrix'] = [];
  const frictions = ingest.frictions.slice(0, 3);
  frictions.forEach((f, i) => {
    rows.push({
      frictionId: f.id,
      frictionLabel: f.title,
      kind: 'friction',
      quantifiedStatusQuo: f.detail || ingest.quantifiedPainHint || 'Validated status-quo friction',
      mvpReliever: `MVP capability that removes: ${f.title}`,
      featureId: `FEAT-0${i + 1}`,
      v2Exclusion: 'Deferred integrations and enterprise customizations',
    });
  });

  const anxiety =
    ingest.criticalAdoptionAnxiety?.trim() || ingest.fourForces.anxiety?.trim();
  if (anxiety && rows.length < 5) {
    rows.push({
      frictionId: 'ANX-01',
      frictionLabel: 'Adoption anxiety',
      kind: 'anxiety',
      quantifiedStatusQuo: anxiety,
      mvpReliever: 'Trust UX that makes outputs auditable (citations / provenance)',
      featureId: `FEAT-0${rows.length + 1}`,
      v2Exclusion: 'Fully autonomous agent actions without human review',
    });
  }
  return rows;
}

function stubFormulation(input: FormulationGenerateInput): FormulationDraft {
  const { ingest, pathway } = input;
  const matrix = buildMatrix(ingest);
  const icp =
    ingest.beachheads.map((b) => b.name).join('; ') ||
    ingest.targetIcpHint ||
    'Primary beachhead ICP from Phase 4';
  const loss =
    ingest.beachheads[0]?.quantifiedStatusQuoLoss ||
    ingest.quantifiedPainHint ||
    'Quantified status-quo loss from Phase 4';
  const pricing = monthlyFromAcv(ingest.targetAcvFloorUsd);
  const deposit = 1000;
  const firstFeature = matrix[0]?.featureId || 'FEAT-01';

  const base: FormulationDraft = {
    hypothesisPathwayId: pathway,
    painFeatureMatrix: matrix,
    phase4GuardrailsAcknowledged: [],
  };

  if (pathway === 'A1_strategyzer_xyz' || pathway === 'A4_sequoia_future_back') {
    base.a1 = {
      masterHypothesis: {
        id: 'HYP-MASTER-05',
        targetIcp: icp,
        triggerEvent:
          ingest.frictions[0]?.switchingTrigger ||
          'Urgent workflow window that forces status-quo rework',
        statusQuoProblem: loss,
        solutionMechanism: matrix.map((r) => r.mvpReliever).join('; '),
        pricingAnchor: pricing,
        xyzPrediction: {
          visitorConversionPercent: 12,
          qualifiedLeadDepositPercent: 20,
          minPaidDepositsOrLois: 5,
          depositAmountUsd: deposit,
          narrativeMarkdown: `At least 12% of targeted visitors convert; ≥5 design partners commit $${deposit} pilot deposits.`,
        },
      },
      variants: ingest.beachheads.slice(0, 2).map((b, i) => ({
        id: `HYP-VAR-${String.fromCharCode(65 + i)}`,
        personaLabel: b.name,
        sourceIcpIds: [b.segmentId],
        heroHook: `${b.name}: end ${b.quantifiedStatusQuoLoss || 'status-quo drag'} with audit-ready automation.`,
        primaryCta: i === 0 ? `Start pilot ($${deposit} deposit)` : 'Book 15-min audit',
        conversionGate: i === 0 ? 'Email + portfolio survey + deposit' : 'Email + sample report request',
        isPrimary: i === 0,
      })),
    };
    if (!base.a1.variants.length) {
      base.a1.variants = [
        {
          id: 'HYP-VAR-A',
          personaLabel: icp,
          sourceIcpIds: [],
          heroHook: 'Replace manual rework with auditable automation in minutes—not days.',
          primaryCta: `Start pilot ($${deposit} deposit)`,
          conversionGate: 'Email + survey + deposit',
          isPrimary: true,
        },
      ];
    }
  }

  if (pathway === 'A2_yc_hair_on_fire') {
    base.a2 = {
      bottleneck: ingest.frictions[0]?.title || 'Acute workflow bottleneck',
      statusQuoBaseline: loss,
      tenXTarget: '≥10× faster or cheaper than status quo on the wedge step',
      ahaMoment: matrix[0]?.mvpReliever || 'Single-loop automation that proves the wedge',
      speedOrCostMultiple: 10,
      wedgeFeatureId: firstFeature,
    };
  }

  if (pathway === 'A3_hbs_switching') {
    base.a3 = {
      push: ingest.fourForces.push || loss,
      pull: ingest.fourForces.pull || matrix.map((r) => r.mvpReliever).join('; '),
      anxiety: ingest.fourForces.anxiety || anxietyFallback(ingest),
      habit: ingest.fourForces.habit || 'Incumbent spreadsheet / BPO / ERP habits',
      switchingNarrative:
        'Push of validated pain + pull of auditable automation must exceed habit + anxiety for the beachhead to switch.',
      primaryRelieverFeatureId: firstFeature,
    };
  }

  return base;
}

function anxietyFallback(ingest: Phase4IngestPack): string {
  return ingest.criticalAdoptionAnxiety || 'Trust / switching anxiety from Phase 4';
}

function stubCanvas(input: CanvasGenerateInput): LeanCanvasDraft {
  const { ingest, formulation, pathway } = input;
  const features = formulation.painFeatureMatrix
    .map((r) => `- ${r.mvpReliever} (${r.featureId})`)
    .join('\n');
  const problems = formulation.painFeatureMatrix
    .map((r) => `- ${r.frictionLabel}: ${r.quantifiedStatusQuo}`)
    .join('\n');
  const alts = ingest.alternatives.map((a) => `- ${a.name}: ${a.functionalFailureMode}`).join('\n');
  const icp = ingest.beachheads.map((b) => b.name).join(', ') || ingest.targetIcpHint || 'Beachhead ICP';
  const pricing = monthlyFromAcv(ingest.targetAcvFloorUsd);

  const draft: LeanCanvasDraft = {
    businessPathwayId: pathway,
    formulationRef: undefined,
  };

  if (pathway === 'B1_lean_canvas_nfx') {
    const bodies: Record<string, string> = {
      problem: `${problems}\n\nExisting alternatives:\n${alts || '- Status quo tools'}`,
      solution: features || '- Core MVP wedge',
      uniqueValueProposition:
        formulation.a1?.masterHypothesis.solutionMechanism ||
        'Turn validated workflow pain into an auditable, ERP-ready outcome in minutes.',
      unfairAdvantage:
        '- Domain evidence from Phase 4 discovery\n- Warm design-partner pool\n- Trust / citation UX',
      customerSegments: `${icp}\n\nEarly adopter trigger: ${ingest.frictions[0]?.switchingTrigger || 'urgent batch window'}`,
      keyMetrics:
        '- Landing survey completion ≥7–12%\n- ≥5 paid pilot deposits / LOIs\n- Activation: first batch with low manual edits',
      channels: `- Warm pool: ${ingest.designPartnerWarmPoolSize} design partners\n- Targeted outbound\n- Free tool wedge (no paid search until CAC payback < 4 mo)`,
      costStructure:
        '- Lean infra + LLM/OCR COGS\n- Founder-built MVP (low cash burn)\n- Light outbound stack',
      revenueStreams: pricing,
    };
    const blocks = emptyMauryaBlocks().map((b) => {
      const body = bodies[b.key] || '';
      return {
        ...b,
        bodyMarkdown: body,
        teaserBullets: teasersFromBody(body),
        evidenceRefs: formulation.painFeatureMatrix.map((r) => r.frictionId),
      };
    });
    draft.b1 = {
      blocks,
      moats: {
        immediate: [
          'Domain credibility + Phase 4 warm design partners',
          'Auditability / provenance UX vs black-box AI',
          'Last-mile export into buyer workflow (CSV/ERP templates)',
        ],
        longRun: [
          'Human-in-the-loop correction data flywheel',
          'System-of-record switching costs after portfolio history accumulates',
          'Cross-portfolio benchmarking network effects',
        ],
      },
    };
  }

  if (pathway === 'B2_osterwalder_bmc') {
    draft.b2 = {
      keyPartners: 'Warm design partners; optional ERP consultants; LLM/OCR vendors',
      keyActivities: 'Extraction quality; citation UX; outbound GTM; pilot success',
      keyResources: 'Domain corpus; model prompts; founder engineering; DP relationships',
      valuePropositions:
        formulation.a1?.masterHypothesis.solutionMechanism || features || 'Auditable automation wedge',
      customerRelationships: 'High-touch pilots → self-serve with concierge onboarding',
      channels: `Warm pool (${ingest.designPartnerWarmPoolSize}); outbound; content wedge`,
      customerSegments: icp,
      costStructure: 'Infra + inference COGS + outbound tools; founder labor',
      revenueStreams: pricing,
    };
  }

  if (pathway === 'B3_sequoia_unit_econ') {
    const acv = ingest.targetAcvFloorUsd || 14400;
    draft.b3 = {
      tamNarrative: `Beachhead SAM from Phase 3/4; expand adjacent ICPs after NDR proof.`,
      ndrTargetPercent: 110,
      cacPaybackMonths: 4,
      grossMarginTargetPercent: 85,
      pathTo100mArr: 'Vertical wedge → adjacent personas → platform modules over 7–10 years',
      year1SomArrUsd: Math.round(acv * 20),
    };
  }

  if (pathway === 'B4_yc_default_alive') {
    draft.b4 = {
      monthlyBurnUsd: 600,
      wowGrowthPercent: 5,
      monthsToRamen: 6,
      personalRunwayMonths: 8,
      ramenRevenueTargetUsd: 8000,
      notes: 'Bootstrapped default-alive math; prioritize paid pilots over vanity waitlists.',
    };
  }

  return draft;
}

function stubRats(input: RatExtractInput): RatAssumption[] {
  const pricing = monthlyFromAcv(input.ingest.targetAcvFloorUsd);
  const rows: RatAssumption[] = [
    {
      id: 'RAT-PRC-01',
      category: 'pricing',
      statement:
        'Buyers who verbally validated ACV will commit a refundable pilot deposit / paid LOI before full build.',
      riskLevel: 'CRITICAL',
      whyItMatters: 'Verbal WTP often overstates budget sign-off speed.',
      sourceBlock: 'revenueStreams',
      impactIfWrong: 5,
      evidenceStrength: 2,
      riskScore: computeRiskScore(5, 2),
      phase6Experiment: 'Painted-door pricing gate to warm DPs + targeted prospects',
      passFailCriterion: '≥5 paid $1,000 deposits or signed pilot LOIs',
      suggestedPhase6Instrument: 'pricing_cta',
    },
    {
      id: 'RAT-SOL-01',
      category: 'solution',
      statement:
        'Auditability / citation UX is sufficient for users to trust outputs without full manual re-read.',
      riskLevel: 'CRITICAL',
      whyItMatters: 'If users re-read 100%, time-savings UVP collapses.',
      sourceBlock: 'solution',
      impactIfWrong: 5,
      evidenceStrength: 2,
      riskScore: computeRiskScore(5, 2),
      phase6Experiment: 'Concierge / Wizard-of-Oz prototype with design partners',
      passFailCriterion: 'Manual review time drops to a fraction of status-quo baseline',
      suggestedPhase6Instrument: 'concierge',
    },
    {
      id: 'RAT-PRC-02',
      category: 'pricing',
      statement: `Buyers accept hybrid recurring pricing (${pricing}) over pure transactional pricing.`,
      riskLevel: 'HIGH',
      whyItMatters: 'Pure transactional pricing destabilizes MRR goals.',
      sourceBlock: 'revenueStreams',
      impactIfWrong: 4,
      evidenceStrength: 2,
      riskScore: computeRiskScore(4, 2),
      phase6Experiment: 'A/B pricing tiers on landing page',
      passFailCriterion: '≥60% of qualified leads select the recurring anchor tier',
      suggestedPhase6Instrument: 'fake_door',
    },
    {
      id: 'RAT-SOL-02',
      category: 'solution',
      statement: 'Core extraction accuracy on real buyer artifacts meets pilot bar without heavy HITL.',
      riskLevel: 'HIGH',
      whyItMatters: 'High error rates cause immediate pilot churn.',
      sourceBlock: 'solution',
      impactIfWrong: 4,
      evidenceStrength: 2,
      riskScore: computeRiskScore(4, 2),
      phase6Experiment: 'Benchmark on redacted artifacts collected in discovery',
      passFailCriterion: '≥97% accuracy on core fields without intervention',
      suggestedPhase6Instrument: 'benchmark',
    },
  ];
  return rows;
}

export const stubHypothesisProvider: HypothesisGenerationProvider = {
  id: 'stub',
  async generateFormulation(input) {
    return { data: stubFormulation(input), providerId: 'stub', model: null };
  },
  async generateLeanCanvas(input) {
    return { data: stubCanvas(input), providerId: 'stub', model: null };
  },
  async extractRats(input) {
    return { data: stubRats(input), providerId: 'stub', model: null };
  },
};

export function stubGenerateFormulation(
  input: FormulationGenerateInput,
): ProviderResult<FormulationDraft> {
  return { data: stubFormulation(input), providerId: 'stub', model: null };
}

export function stubGenerateCanvas(input: CanvasGenerateInput): ProviderResult<LeanCanvasDraft> {
  return { data: stubCanvas(input), providerId: 'stub', model: null };
}

export function stubExtractRats(input: RatExtractInput): ProviderResult<RatAssumption[]> {
  return { data: stubRats(input), providerId: 'stub', model: null };
}
