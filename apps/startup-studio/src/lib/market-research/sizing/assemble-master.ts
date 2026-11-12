import {
  DOSSIER_ARTIFACT_KEY,
  PRIMARY_LOG_ARTIFACT_KEY,
  SCOPE_ARTIFACT_KEY,
} from '@/lib/market-research/artifacts/keys';
import type { DossierDraft } from '@/lib/market-research/artifacts/dossier-schema';
import type { Phase3Master } from '@/lib/market-research/artifacts/phase3-master-schema';
import type { PrimaryLogDraft, PrimaryLogLocked } from '@/lib/market-research/artifacts/primary-log-schema';
import type { ResearchScopeLocked } from '@/lib/market-research/artifacts/scope-schema';
import { reconcileDivergence } from '@/lib/market-research/sizing/divergence';
import { triangulateMarket } from '@/lib/market-research/sizing/triangulate';

function confidenceBand(pct: number): 'low' | 'medium' | 'high' {
  if (pct >= 80) return 'high';
  if (pct >= 70) return 'medium';
  return 'low';
}

function auditStageGate(input: {
  scope: ResearchScopeLocked;
  bottomUpTamBaseUsd: number;
  samBaseUsd: number;
  primaryMethod: 'bottom_up' | 'top_down' | 'value_theory' | 'blended';
}): Phase3Master['executiveVerdict']['stageGate'] {
  const { scope, bottomUpTamBaseUsd, samBaseUsd, primaryMethod } = input;
  const reasons: string[] = [];

  if (scope.ventureArchetype === 'venture_scale') {
    if (bottomUpTamBaseUsd >= 1_000_000_000) {
      reasons.push('Bottom-Up TAM ≥ $1B supports venture-scale ambition.');
      return {
        recommendation: 'go',
        label: 'GREEN — Venture-scale TAM path',
        archetypeApplied: scope.ventureArchetype,
        primaryMethod,
        reasons,
      };
    }
    if (bottomUpTamBaseUsd < 250_000_000) {
      reasons.push('Bottom-Up TAM < $250M — expand ICP or pivot category.');
      return {
        recommendation: 'pivot',
        label: 'RED — Expand ICP / pivot',
        archetypeApplied: scope.ventureArchetype,
        primaryMethod,
        reasons,
      };
    }
    reasons.push('TAM between $250M–$1B — proceed cautiously with clear path to scale.');
    return {
      recommendation: 'go',
      label: 'YELLOW-GREEN — Conditional go',
      archetypeApplied: scope.ventureArchetype,
      primaryMethod,
      reasons,
    };
  }

  // bootstrapped / side_hustle
  if (samBaseUsd >= 10_000_000) {
    reasons.push(`SAM $${Math.round(samBaseUsd / 1e6)}M clears bootstrapped $10M–$50M band.`);
    reasons.push('SOM constrained by runway and CAC — validate pricing in Phase 4.');
    return {
      recommendation: 'go',
      label: 'GREEN — Bootstrapped SAM sufficient',
      archetypeApplied: scope.ventureArchetype,
      primaryMethod,
      reasons,
    };
  }
  if (samBaseUsd >= scope.minTamThresholdUsd * 0.5) {
    reasons.push('SAM near threshold — tighten ICP or raise ACV before scaling spend.');
    return {
      recommendation: 'go',
      label: 'YELLOW — Proceed with constraints',
      archetypeApplied: scope.ventureArchetype,
      primaryMethod,
      reasons,
    };
  }
  reasons.push('SAM below viable bootstrapped threshold — pivot ICP or pricing.');
  return {
    recommendation: 'no_go',
    label: 'RED — SAM too thin',
    archetypeApplied: scope.ventureArchetype,
    primaryMethod,
    reasons,
  };
}

export function assemblePhase3Master(input: {
  scope: ResearchScopeLocked;
  dossier: DossierDraft;
  primary: PrimaryLogDraft | PrimaryLogLocked | null;
  captureRatePct?: number;
  valueCaptureSharePct?: number;
  targetAcvUsd?: number;
  divergenceRootCause?: Phase3Master['divergence']['rootCause'];
}): Phase3Master {
  const triangulation = triangulateMarket({
    scope: input.scope,
    dossier: input.dossier,
    primary: input.primary,
    captureRatePct: input.captureRatePct,
    valueCaptureSharePct: input.valueCaptureSharePct,
    targetAcvUsd: input.targetAcvUsd,
  });

  const bottomUp = triangulation.find((m) => m.methodology === 'bottom_up')!;
  const topDown = triangulation.find((m) => m.methodology === 'top_down')!;
  const divergence = reconcileDivergence({
    bottomUpTamBaseUsd: bottomUp.tam.baseUsd,
    topDownTamBaseUsd: topDown.tam.baseUsd,
    rootCause: input.divergenceRootCause,
  });

  const primaryMethod =
    divergence.primaryStageGateMethod === 'bottom_up' ? 'bottom_up' : 'blended';
  const stageGate = auditStageGate({
    scope: input.scope,
    bottomUpTamBaseUsd: bottomUp.tam.baseUsd,
    samBaseUsd: bottomUp.sam.baseUsd,
    primaryMethod,
  });

  const primaryDraft = input.primary as PrimaryLogDraft | null;
  const primaryLocked =
    input.primary && 'gate' in input.primary
      ? (input.primary as PrimaryLogLocked)
      : null;

  const confidence =
    primaryLocked?.gate.confidenceAfterPct ??
    primaryDraft?.confidenceAfterPct ??
    input.dossier.overallConfidencePct ??
    70;

  const confidenceRows =
    primaryLocked?.mergedVariableConfidence ||
    primaryDraft?.mergedVariableConfidence ||
    input.dossier.variableConfidence ||
    [];

  const macro = input.dossier.quantitative?.macroSize;
  const trajectory = {
    baselineYear: macro?.baselineYear || 2026,
    baselineValueUsd: macro?.baselineValueUsd,
    forecastYear: macro?.forecastYear || 2031,
    forecastValueUsd: macro?.forecastValueUsd,
    cagrPct: macro?.cagrPct,
    regionalSplit: macro?.regionalSplit || [],
    citations: macro?.citations || [],
  };

  const displayMethod = primaryMethod === 'bottom_up' ? bottomUp : bottomUp;

  const master: Phase3Master = {
    status: 'COMPLETED & LOCKED',
    scopeRef: SCOPE_ARTIFACT_KEY,
    dossierRef: DOSSIER_ARTIFACT_KEY,
    primaryLogRef: PRIMARY_LOG_ARTIFACT_KEY,
    executiveVerdict: {
      stageGate,
      overallConfidencePct: confidence,
      confidenceBand: confidenceBand(confidence),
      confidenceBreakdown: confidenceRows,
      thesisBullets: [
        `Primary method: ${primaryMethod.replace('_', '-')}.`,
        `Bottom-Up TAM base $${bottomUp.tam.baseUsd.toLocaleString('en-US')}.`,
        `SAM base $${bottomUp.sam.baseUsd.toLocaleString('en-US')} · SOM Y1–Y3 $${bottomUp.somY1Y3.baseUsd.toLocaleString('en-US')}.`,
        divergence.triggered
          ? `Divergence ${divergence.ratio}× → stage gate locked to Bottom-Up.`
          : 'Top-Down and Bottom-Up within 3× — blended cross-check OK.',
        stageGate.label,
      ].slice(0, 5),
    },
    macroForecast: {
      trajectory,
      strategicTailwinds: input.dossier.qualitative?.analystPredictions || [],
    },
    triangulation,
    divergence,
    displayTable: {
      tam: {
        ...displayMethod.tam,
        scopeDefinition: displayMethod.scopeDefinition,
        citations: displayMethod.citations,
      },
      sam: {
        ...displayMethod.sam,
        scopeDefinition: 'Reachable ICP accounts × ACV',
        citations: displayMethod.citations,
      },
      som: {
        ...displayMethod.somY1Y3,
        scopeDefinition: 'SAM × capture rate (runway/CAC clamped)',
        citations: displayMethod.citations,
      },
    },
    qualitative: {
      portersFiveForces: input.dossier.qualitative?.portersFiveForces,
      competitiveLandscape: input.dossier.qualitative?.competitiveLandscape || [],
      wedgeSummary: input.dossier.qualitative?.jtbdSwitchingNotes,
    },
    decisionMatrix: [
      {
        decision: 'mvp_feature_scope',
        insight: 'Wedge against status-quo friction clusters from secondary research.',
        mandatoryAction: 'Ship the single workflow that removes the top JTBD pain cluster.',
      },
      {
        decision: 'pricing_packaging',
        insight: `ACV floor $${input.scope.targetAcvFloorUsd.toLocaleString('en-US')} anchored to incumbent/status-quo spend.`,
        mandatoryAction: 'Test smoke-test price near ACV floor in Phase 4 Van Westendorp.',
      },
      {
        decision: 'primary_gtm',
        insight: 'Founder-led outbound + community in locked geo before paid acquisition.',
        mandatoryAction: 'Prioritize channels where ICP buyers already congregate.',
      },
      {
        decision: 'roadmap_moat',
        insight: 'Accumulate proprietary workflow data competitors cannot scrape.',
        mandatoryAction: 'Instrument system-of-record events from week one.',
      },
    ],
    phase4Handoff: {
      recommendedSmokeTestPriceUsd: Math.round(input.scope.targetAcvFloorUsd / 12),
      recommendedGtmChannel: 'Founder-led outbound',
      pricingHypothesisNotes: `Anchor near $${input.scope.targetAcvFloorUsd} ACV with monthly smoke-test option.`,
      jtbdPainThemes: (input.dossier.jtbdPainClusters || []).map((c) => c.theme),
      suggestedPhase4Work: ['mom_test_interviews', 'van_westendorp_wtp', 'smoke_landing'],
      pretotypingGuardrails: [
        'Do not treat Stage 3 account tallies as demand proof.',
        'Keep Validation budget midpoint as hard CAC experiment ceiling.',
      ],
    },
    phase4Gateway: {
      status: 'UNLOCKED',
      nextPhase: 'validation',
      interviewTargetCount: 12,
      unlockedWorkspaceTools: ['interview_scripts', 'wtp_survey', 'smoke_landing'],
    },
    executiveMemoMarkdown: [
      `# Phase 3 Market Sizing`,
      ``,
      `**Verdict:** ${stageGate.label} (${stageGate.recommendation})`,
      ``,
      `## Thesis`,
      ...stageGate.reasons.map((r) => `- ${r}`),
      ``,
      `## Triangulation (base)`,
      `- Bottom-Up TAM: $${bottomUp.tam.baseUsd.toLocaleString('en-US')}`,
      `- Top-Down TAM: $${topDown.tam.baseUsd.toLocaleString('en-US')}`,
      `- Divergence: ${divergence.ratio}×${divergence.triggered ? ' (Bottom-Up primary)' : ''}`,
      ``,
      `Confidence: ${confidence}% (${confidenceBand(confidence)}).`,
      ``,
      `_Typed JSON is the source of truth; this memo is derived._`,
    ].join('\n'),
    lockedAt: new Date().toISOString(),
  };

  return master;
}
